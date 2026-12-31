"""Offline DynamoDB and API contract test. No real accounts or network."""

import json
import os
import uuid
from unittest.mock import patch
from moto import mock_aws

with (
    mock_aws(),
    patch.dict(os.environ, TABLE="reports", AWS_DEFAULT_REGION="us-east-2"),
):
    import handler as h

    h.db.create_table(
        TableName=h.table,
        KeySchema=[
            {"AttributeName": "owner", "KeyType": "HASH"},
            {"AttributeName": "item", "KeyType": "RANGE"},
        ],
        AttributeDefinitions=[
            {"AttributeName": k, "AttributeType": "S"} for k in ("owner", "item")
        ],
        BillingMode="PAY_PER_REQUEST",
    )

    def request(route="GET /reports", user="one", body=None, code=200):
        response = h.handle(
            dict(
                routeKey=route,
                requestContext={
                    "authorizer": {
                        "jwt": {"claims": {"token_use": "access", "sub": user}}
                    }
                },
                pathParameters={"id": report},
                body=json.dumps(body),
            ),
            None,
        )
        assert response["statusCode"] == code, response
        return json.loads(response["body"])

    put = "PUT /reports/{id}"
    delete = "DELETE /reports/{id}"
    report = str(uuid.uuid4())
    payload = {"kind": "local", "results": {k: "Review" for k in h.RULES}}
    request(user="", code=401)
    request(put, body=dict(payload, source="blocked"), code=400)
    request(put, body=payload, code=202)
    request(put, body=payload)
    assert request()["used"] == 1 and request()["items"][0]["phase"] == "queued"
    assert request(user="two")["items"] == []
    request(delete, user="two")
    event = {
        "Records": [
            {
                "eventName": "INSERT",
                "dynamodb": {"Keys": h.key("one", "report/" + report)},
            }
        ]
    }
    h.handle(event, None)
    h.handle(event, None)
    assert request()["items"][0]["summary"]["review"] == 20
    request(delete)
    h.handle(event, None)
    assert request()["items"] == []
    for n in range(9):
        report = str(uuid.uuid4())
        request(put, body=payload, code=202)
    report = str(uuid.uuid4())
    request(put, body=payload, code=429)
    assert request()["used"] == 10
    with patch("handler.time.time", return_value=h.time.time() + 31 * h.DAY):
        assert not request()["items"]
    print(
        "Auth, input, quota, retry, background processing, isolation, delete and expiry passed"
    )
