import pytest
from pydantic import ValidationError
from backend.app.schemas import UserCreate, UserLogin, AsignaturaCreate
from backend.app.routers.gestion import StudentData
from backend.app.auth import create_access_token


def test_login_normalizes_email_but_preserves_password():
    data = UserLogin(correo="  DOCENTE@universidad.cl ", contrasena="  Clave exacta!  ")
    assert str(data.correo) == "docente@universidad.cl"
    assert data.contrasena == "  Clave exacta!  "


def test_names_unicode_and_rut_have_canonical_form():
    data = StudentData(nombre="  Jose\u0301  Pérez\n López ", correo=" Alumno@uct.cl ", rut="12.345.678-k")
    assert data.nombre == "José Pérez López"
    assert str(data.correo) == "alumno@uct.cl"
    assert data.rut == "12345678-K"


@pytest.mark.parametrize("name", ["", " ", "\n\t"])
def test_whitespace_only_names_are_not_accepted(name):
    with pytest.raises(ValidationError):
        UserCreate(nombre=name, correo="valid@example.org", contrasena="Password123!")
    with pytest.raises(ValidationError):
        AsignaturaCreate(nombre=name, periodo="2", ano=2026)


def test_student_creation_and_duplicate_detection_use_normalized_values(client, seeded_teacher):
    teacher, course = seeded_teacher["teacher"], seeded_teacher["course"]
    headers = {"Authorization": "Bearer " + create_access_token({"sub": str(teacher.id)})}
    url = f"/api/asignaturas/{course.id}/estudiantes"
    first = client.post(url, headers=headers, json={"nombre": "  Ana  Pérez ", "correo": " ANA@example.org ", "rut": "12.345.678-k"})
    assert first.status_code == 200, first.text
    assert first.json()["nombre"] == "Ana Pérez"
    assert first.json()["rut"] == "12345678-K"
    assert client.post(url, headers=headers, json={"nombre": "Otra Ana", "correo": "ana@example.org"}).status_code == 409


def test_csv_import_uses_the_same_name_and_email_rules(client, seeded_teacher):
    teacher, course = seeded_teacher["teacher"], seeded_teacher["course"]
    headers = {"Authorization": "Bearer " + create_access_token({"sub": str(teacher.id)})}
    csv = "nombre,correo,rut\n  Ana  Pérez , ANA@example.org ,12.345.678-k\nAna,ana@example.org,\n"
    result = client.post(f"/api/asignaturas/{course.id}/estudiantes/csv", headers=headers, files={"file": ("alumnos.csv", csv.encode(), "text/csv")})
    assert result.status_code == 200, result.text
    assert result.json()["cargados_exitosamente"] == 1
    assert result.json()["duplicados_omitidos"] == 1
    assert result.json()["estudiantes"][0]["nombre"] == "Ana Pérez"
