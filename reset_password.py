from getpass import getpass
from app import connect
from werkzeug.security import generate_password_hash

password = getpass("New password (12–128 characters): ")
if not 12 <= len(password) <= 128 or password != getpass("Repeat password: "):
    raise SystemExit("Passwords do not match or invalid length")
with connect() as con:
    con.execute("UPDATE state SET auth=%s WHERE id=1", (generate_password_hash(password),))
    con.execute("DELETE FROM attempts")
print("Password changed. Sign in again.")
