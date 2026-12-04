"""Conservative normalization for identifiers; assessment content is left intact."""
import re
import unicodedata
from typing import Annotated
from pydantic import BeforeValidator, EmailStr


def normalize_name(value):
    if not isinstance(value, str):
        raise ValueError("Indica un texto válido")
    result = re.sub(r"\s+", " ", unicodedata.normalize("NFC", value).strip())
    if not result:
        raise ValueError("El nombre no puede estar vacío")
    return result


def normalize_email(value):
    return value.strip().lower() if isinstance(value, str) else value


def normalize_rut(value):
    if not isinstance(value, str):
        return value
    compact = re.sub(r"[.\s]", "", value).upper()
    if re.fullmatch(r"\d{7,8}[\dK]", compact):
        return compact[:-1] + "-" + compact[-1]
    return compact


NormalizedName = Annotated[str, BeforeValidator(normalize_name)]
NormalizedEmail = Annotated[EmailStr, BeforeValidator(normalize_email)]
NormalizedRut = Annotated[str, BeforeValidator(normalize_rut)]
