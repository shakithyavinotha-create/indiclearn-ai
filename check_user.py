from app import app
from database import db
from models.user import User


def list_all_users():
    with app.app_context():
        users = User.query.all()
        if not users:
            print("\nNo users found in the database.\n")
            return
        print("\n--- All registered users ---")
        for u in users:
            print(f"id: {u.id}  |  username: {u.username!r}  |  email: {u.email!r}")
        print("-----------------------------\n")


def find_user_by_username():
    username = input("Enter the username to look up: ").strip()
    with app.app_context():
        u = User.query.filter_by(username=username).first()
        if not u:
            print(f"\nNo user found with username {username!r}\n")
            return
        print(f"\nFound user -> id: {u.id}, username: {u.username!r}, email: {u.email!r}\n")


def reset_password():
    username = input("Enter the username whose password you want to reset: ").strip()
    new_password = input("Enter the NEW password (min 6 chars): ").strip()

    if len(new_password) < 6:
        print("\nPassword must be at least 6 characters. Aborted.\n")
        return

    with app.app_context():
        u = User.query.filter_by(username=username).first()
        if not u:
            print(f"\nNo user found with username {username!r}. Nothing changed.\n")
            return

        u.set_password(new_password)
        db.session.commit()
        print(f"\n✅ Password reset done for username {u.username!r} (email: {u.email!r})")
        print(f"   You can now log in with email: {u.email}  and the new password you just set.\n")


def main():
    while True:
        print("=" * 50)
        print("IndicLearn AI — Account Diagnostic Tool")
        print("=" * 50)
        print("1. List all registered users (see exact usernames & emails)")
        print("2. Look up a single user by username")
        print("3. Reset a user's password")
        print("4. Exit")
        choice = input("Choose an option (1-4): ").strip()

        if choice == "1":
            list_all_users()
        elif choice == "2":
            find_user_by_username()
        elif choice == "3":
            reset_password()
        elif choice == "4":
            print("Bye!")
            break
        else:
            print("\nInvalid choice, try again.\n")


if __name__ == "__main__":
    main()