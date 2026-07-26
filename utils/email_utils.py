from flask import current_app, url_for
from flask_mail import Message
from extensions import mail


def send_verification_email(user):
    token = user.generate_verification_token()
    verify_url = url_for('verify_email', token=token, _external=True)

    msg = Message(
        subject="Verify your IndicLearn AI account",
        recipients=[user.email],
    )
    msg.body = (
        f"Hi {user.username},\n\n"
        f"Please verify your email to activate your IndicLearn AI account:\n"
        f"{verify_url}\n\n"
        f"This link expires in 1 hour.\n"
    )
    mail.send(msg)