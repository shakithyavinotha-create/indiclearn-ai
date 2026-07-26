"""
services/certificate_service.py
Generates a professional PDF certificate using reportlab and saves it
to static/certificates/.
"""

import os
from reportlab.lib.pagesizes import landscape, A4
from reportlab.lib.units import cm
from reportlab.lib.colors import HexColor
from reportlab.pdfgen import canvas

# backend/services/ -> backend/  -> backend/static/certificates
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CERT_DIR = os.path.join(BASE_DIR, 'static', 'certificates')
os.makedirs(CERT_DIR, exist_ok=True)


def generate_certificate_pdf(path, user_name, language_name, level, certificate_number, issued_date):
    width, height = landscape(A4)
    c = canvas.Canvas(path, pagesize=landscape(A4))

    # Outer + inner border
    c.setStrokeColor(HexColor('#FF6B35'))
    c.setLineWidth(6)
    c.rect(1 * cm, 1 * cm, width - 2 * cm, height - 2 * cm)
    c.setStrokeColor(HexColor('#7C3AED'))
    c.setLineWidth(1.5)
    c.rect(1.3 * cm, 1.3 * cm, width - 2.6 * cm, height - 2.6 * cm)

    c.setFont("Helvetica-Bold", 30)
    c.setFillColor(HexColor('#1F2937'))
    c.drawCentredString(width / 2, height - 3.2 * cm, "Certificate of Completion")

    c.setFont("Helvetica", 14)
    c.setFillColor(HexColor('#6B7280'))
    c.drawCentredString(width / 2, height - 4.2 * cm, "IndicLearn AI proudly presents this certificate to")

    c.setFont("Helvetica-Bold", 26)
    c.setFillColor(HexColor('#FF6B35'))
    c.drawCentredString(width / 2, height - 5.6 * cm, user_name)

    c.setFont("Helvetica", 14)
    c.setFillColor(HexColor('#374151'))
    c.drawCentredString(width / 2, height - 7 * cm, f"for successfully completing the {level} level")
    c.drawCentredString(width / 2, height - 7.7 * cm, f"of {language_name} on IndicLearn AI")

    c.setFont("Helvetica", 10)
    c.setFillColor(HexColor('#9CA3AF'))
    c.drawCentredString(width / 2, 2.6 * cm, f"Certificate No: {certificate_number}")
    c.drawCentredString(width / 2, 2.1 * cm, f"Issued on: {issued_date.strftime('%d %B %Y')}")

    c.showPage()
    c.save()