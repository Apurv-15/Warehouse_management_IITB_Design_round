from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import exception_handler


class DomainError(Exception):
    def __init__(
        self,
        code: str,
        message: str,
        http_status: int = status.HTTP_400_BAD_REQUEST,
        field_errors: dict | None = None,
    ):
        self.code = code
        self.message = message
        self.http_status = http_status
        self.field_errors = field_errors or {}
        super().__init__(message)


def custom_exception_handler(exc, context):
    if isinstance(exc, DomainError):
        return Response(
            {
                "error": {
                    "code": exc.code,
                    "message": exc.message,
                    "field_errors": exc.field_errors,
                }
            },
            status=exc.http_status,
        )

    response = exception_handler(exc, context)
    if response is None:
        return None

    code = "VALIDATION_ERROR"
    if response.status_code == status.HTTP_401_UNAUTHORIZED:
        code = "UNAUTHORIZED"
    elif response.status_code == status.HTTP_403_FORBIDDEN:
        code = "FORBIDDEN"
    elif response.status_code == status.HTTP_404_NOT_FOUND:
        code = "NOT_FOUND"
    elif response.status_code == status.HTTP_429_TOO_MANY_REQUESTS:
        code = "RATE_LIMITED"

    field_errors = {}
    message = "Request failed."
    if isinstance(response.data, dict):
        if "detail" in response.data:
            message = str(response.data["detail"])
        else:
            field_errors = {
                k: [str(v) for v in (val if isinstance(val, list) else [val])]
                for k, val in response.data.items()
            }
            message = "Validation failed."
    elif isinstance(response.data, list) and response.data:
        message = str(response.data[0])

    response.data = {
        "error": {
            "code": code,
            "message": message,
            "field_errors": field_errors,
        }
    }
    return response
