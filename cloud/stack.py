import json
from pathlib import Path

site = "https://preview.d2rrc7x8z2rut4.amplifyapp.com"
resources = {}


def add(name, kind, **props):
    resources[name] = dict(Type="AWS::" + kind, Properties=props)
    return {"Ref": name}


def sub(text):
    return {"Fn::Sub": text}


def attr(name, field="Arn"):
    return {"Fn::GetAtt": [name, field]}


pool = add(
    "Accounts",
    "Cognito::UserPool",
    UserPoolTier="LITE",
    UsernameAttributes=["email"],
    AutoVerifiedAttributes=["email"],
    UsernameConfiguration={"CaseSensitive": False},
    AccountRecoverySetting={
        "RecoveryMechanisms": [{"Name": "verified_email", "Priority": 1}]
    },
    Policies={
        "PasswordPolicy": {
            "MinimumLength": 12,
            "RequireSymbols": False,
            "RequireNumbers": True,
            "RequireUppercase": True,
            "RequireLowercase": True,
        }
    },
)
client = add(
    "Client",
    "Cognito::UserPoolClient",
    UserPoolId=pool,
    GenerateSecret=False,
    AllowedOAuthFlowsUserPoolClient=True,
    AllowedOAuthFlows=["code"],
    AllowedOAuthScopes=["openid", "email"],
    SupportedIdentityProviders=["COGNITO"],
    CallbackURLs=[site + "/"],
    LogoutURLs=[site + "/"],
    PreventUserExistenceErrors="ENABLED",
    AccessTokenValidity=1,
    IdTokenValidity=1,
    RefreshTokenValidity=1,
    EnableTokenRevocation=True,
)
prefix = sub("shipready-${AWS::AccountId}-oh")
add("Login", "Cognito::UserPoolDomain", UserPoolId=pool, Domain=prefix)
table = add(
    "Reports",
    "DynamoDB::Table",
    AttributeDefinitions=[
        {"AttributeName": k, "AttributeType": "S"} for k in ["owner", "item"]
    ],
    KeySchema=[
        {"AttributeName": "owner", "KeyType": "HASH"},
        {"AttributeName": "item", "KeyType": "RANGE"},
    ],
    ProvisionedThroughput={"ReadCapacityUnits": 5, "WriteCapacityUnits": 5},
    TimeToLiveSpecification={"AttributeName": "expires", "Enabled": True},
    StreamSpecification={"StreamViewType": "KEYS_ONLY"},
)
log = add(
    "Logs",
    "Logs::LogGroup",
    LogGroupName="/aws/lambda/ShipReadyReportsV1",
    RetentionInDays=7,
)


def allow(actions, target):
    return {"Effect": "Allow", "Action": actions.split(), "Resource": target}


add(
    "Execution",
    "IAM::Role",
    AssumeRolePolicyDocument={
        "Version": "2012-10-17",
        "Statement": [
            {
                "Effect": "Allow",
                "Principal": {"Service": "lambda.amazonaws.com"},
                "Action": "sts:AssumeRole",
            }
        ],
    },
    Policies=[
        {
            "PolicyName": "ReportsOnly",
            "PolicyDocument": {
                "Version": "2012-10-17",
                "Statement": [
                    allow(
                        "dynamodb:GetItem dynamodb:Query dynamodb:UpdateItem dynamodb:PutItem dynamodb:DeleteItem",
                        attr("Reports"),
                    ),
                    allow(
                        "dynamodb:DescribeStream dynamodb:GetRecords dynamodb:GetShardIterator dynamodb:ListStreams",
                        attr("Reports", "StreamArn"),
                    ),
                    allow("logs:CreateLogStream logs:PutLogEvents", attr("Logs")),
                ],
            },
        }
    ],
)
fn = add(
    "Service",
    "Lambda::Function",
    FunctionName="ShipReadyReportsV1",
    Runtime="python3.12",
    Handler="index.handle",
    MemorySize=128,
    Timeout=10,
    Role=attr("Execution"),
    Environment={"Variables": {"TABLE": table}},
    Code={"ZipFile": Path(__file__).with_name("handler.py").read_text()},
)
add(
    "Jobs",
    "Lambda::EventSourceMapping",
    FunctionName=fn,
    EventSourceArn=attr("Reports", "StreamArn"),
    StartingPosition="TRIM_HORIZON",
    BatchSize=5,
    MaximumRetryAttempts=5,
    BisectBatchOnFunctionError=True,
    FilterCriteria={"Filters": [{"Pattern": json.dumps({"eventName": ["INSERT"]})}]},
)
api = add(
    "Api",
    "ApiGatewayV2::Api",
    Name="ShipReadyReports",
    ProtocolType="HTTP",
    CorsConfiguration={
        "AllowOrigins": [site],
        "AllowMethods": ["GET", "PUT", "DELETE"],
        "AllowHeaders": ["Authorization", "Content-Type"],
        "MaxAge": 300,
    },
)
auth = add(
    "Auth",
    "ApiGatewayV2::Authorizer",
    Name="Cognito",
    ApiId=api,
    AuthorizerType="JWT",
    IdentitySource=["$request.header.Authorization"],
    JwtConfiguration={
        "Audience": [client],
        "Issuer": sub("https://cognito-idp.${AWS::Region}.amazonaws.com/${Accounts}"),
    },
)
add(
    "Endpoint",
    "ApiGatewayV2::Integration",
    ApiId=api,
    IntegrationType="AWS_PROXY",
    IntegrationUri=attr("Service"),
    PayloadFormatVersion="2.0",
)
for name, route in [
    ("List", "GET /reports"),
    ("Save", "PUT /reports/{id}"),
    ("Remove", "DELETE /reports/{id}"),
]:
    add(
        name,
        "ApiGatewayV2::Route",
        ApiId=api,
        RouteKey=route,
        AuthorizationType="JWT",
        AuthorizationScopes=["openid"],
        AuthorizerId=auth,
        Target=sub("integrations/${Endpoint}"),
    )
add(
    "Invoke",
    "Lambda::Permission",
    Action="lambda:InvokeFunction",
    FunctionName=fn,
    Principal="apigateway.amazonaws.com",
    SourceArn=sub(
        "arn:aws:execute-api:${AWS::Region}:${AWS::AccountId}:${Api}/*/*/reports*"
    ),
)
add(
    "Stage",
    "ApiGatewayV2::Stage",
    ApiId=api,
    StageName="$default",
    AutoDeploy=True,
    DefaultRouteSettings={"ThrottlingBurstLimit": 5, "ThrottlingRateLimit": 2},
)
outputs = {
    "ApiUrl": attr("Api", "ApiEndpoint"),
    "ClientId": client,
    "LoginUrl": sub(
        "https://shipready-${AWS::AccountId}-oh.auth.${AWS::Region}.amazoncognito.com"
    ),
}
template = {
    "Resources": resources,
    "Outputs": {k: {"Value": v} for k, v in outputs.items()},
}
if __name__ == "__main__":
    print(json.dumps(template, separators=(",", ":")))
