"""API Gateway verifies Cognito tokens. Only enumerated check results leave the browser."""

import json
import os
import re
import time
import boto3
from botocore.exceptions import ClientError

RULES = "BUTTON FIELD LINK FRAME CAPTION TABLE DESC LANG TITLE VIEW MAIN HEADING ALT SIZE TEST BUILD NODE STRICT RETURN SETUP".split()
STATES = ["Not selected", "Not applicable", "Present", "Review"]
LIMIT = 10
DAY = 86400
db = boto3.client("dynamodb")
table = os.environ["TABLE"]


def key(owner, item):
    return {"owner": {"S": owner}, "item": {"S": item}}


def load(k):
    return db.get_item(TableName=table, Key=k, ConsistentRead=True).get("Item", {})


def reply(status, **data):
    return {
        "statusCode": status,
        "headers": {"content-type": "application/json", "cache-control": "no-store"},
        "body": json.dumps(data),
    }


def process(record):
    if record["eventName"] != "INSERT":
        return
    k = record["dynamodb"]["Keys"]
    if not k["item"]["S"].startswith("report/"):
        return
    row = load(k)
    if not row or row["phase"]["S"] != "queued":
        return
    results = json.loads(row["results"]["S"])
    checks = [rule for rule in RULES if results[rule] in ("Present", "Review")]
    actions = [rule for rule in checks if results[rule] == "Review"]
    summary = dict(checked=len(checks), review=len(actions), first=actions[:3])
    try:
        db.update_item(
            TableName=table,
            Key=k,
            UpdateExpression="SET phase=:done, summary=:summary",
            ConditionExpression="phase=:q AND created=:c",
            ExpressionAttributeValues={
                ":done": {"S": "ready"},
                ":summary": {"S": json.dumps(summary)},
                ":q": {"S": "queued"},
                ":c": row["created"],
            },
        )
    except ClientError as e:
        if e.response["Error"]["Code"] != "ConditionalCheckFailedException":
            raise


def handle(event, context):
    if "Records" in event:
        for record in event["Records"]:
            process(record)
        return
    claims = (
        event.get("requestContext", {})
        .get("authorizer", {})
        .get("jwt", {})
        .get("claims", {})
    )
    user = claims.get("sub", "")
    if claims.get("token_use") != "access" or not re.fullmatch(
        "[a-zA-Z0-9_-]{1,64}", user
    ):
        return reply(401, error="Sign in again.")
    now = int(time.time())
    quota = key(user, "usage/" + str(now // DAY))
    route = event.get("routeKey")
    if route == "GET /reports":
        data = db.query(
            TableName=table,
            KeyConditionExpression="#o=:u AND begins_with(#i,:p)",
            ExpressionAttributeNames={"#o": "owner", "#i": "item"},
            ExpressionAttributeValues={":u": {"S": user}, ":p": {"S": "report/"}},
            ConsistentRead=True,
        )
        items = []
        for row in data["Items"]:
            if int(row["expires"]["N"]) <= now:
                continue
            phase = row["phase"]["S"]
            created = int(row["created"]["N"])
            if phase == "queued" and now - created > 300:
                phase = "delayed"
            items.append(
                dict(
                    id=row["item"]["S"][7:],
                    created=created,
                    phase=phase,
                    kind=row["kind"]["S"],
                    results=json.loads(row["results"]["S"]),
                    summary=json.loads(row.get("summary", {"S": "null"})["S"]),
                )
            )
        return reply(
            200,
            items=sorted(items, key=lambda x: -x["created"]),
            used=int(load(quota).get("used", {"N": "0"})["N"]),
            limit=LIMIT,
            reset=(now // DAY + 1) * DAY,
        )
    ident = (event.get("pathParameters") or {}).get("id", "")
    if not re.fullmatch(
        "[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}", ident
    ):
        return reply(400, error="Invalid report.")
    k = key(user, "report/" + ident)
    if route == "DELETE /reports/{id}":
        db.delete_item(TableName=table, Key=k)
        return reply(200, deleted=True)
    if route != "PUT /reports/{id}":
        return reply(404, error="Unknown request.")
    try:
        raw = event.get("body", "")
        if len(raw) > 2048:
            raise ValueError()
        body = json.loads(raw)
        results = body["results"]
        if (
            set(body) != {"kind", "results"}
            or body["kind"] not in ("local", "github", "sample")
            or not isinstance(results, dict)
            or set(results) != set(RULES)
            or any(r not in STATES for r in results.values())
        ):
            raise ValueError()
    except (TypeError, ValueError, KeyError, RecursionError):
        return reply(400, error="Invalid check results.")
    row = {
        **k,
        "kind": {"S": body["kind"]},
        "created": {"N": str(now)},
        "expires": {"N": str(now + 30 * DAY)},
        "phase": {"S": "queued"},
        "results": {"S": json.dumps(results, separators=(",", ":"))},
    }
    try:
        db.transact_write_items(
            TransactItems=[
                {
                    "Put": {
                        "TableName": table,
                        "Item": row,
                        "ConditionExpression": "attribute_not_exists(#i)",
                        "ExpressionAttributeNames": {"#i": "item"},
                    }
                },
                {
                    "Update": {
                        "TableName": table,
                        "Key": quota,
                        "UpdateExpression": "SET expires=:ttl ADD used :one",
                        "ConditionExpression": "attribute_not_exists(used) OR used < :max",
                        "ExpressionAttributeValues": {
                            ":ttl": {"N": str(now + 2 * DAY)},
                            ":one": {"N": "1"},
                            ":max": {"N": str(LIMIT)},
                        },
                    }
                },
            ]
        )
    except ClientError as e:
        if e.response["Error"]["Code"] != "TransactionCanceledException":
            raise
        if load(k):
            return reply(200, id=ident)
        if int(load(quota).get("used", {"N": "0"})["N"]) >= LIMIT:
            return reply(429, error="Daily save limit reached. Try tomorrow.")
        return reply(503, error="Please retry in a moment.")
    return reply(202, id=ident)
