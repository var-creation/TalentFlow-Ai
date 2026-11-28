"""
file_validator.py — Resume file validation for TalentFlow.

Checks performed (in order):
  1. File object is present and has a filename
  2. Extension is pdf | docx | txt
  3. File is not empty (size > 0)
  4. File does not exceed MAX_FILE_BYTES
  5. File is not corrupt / unreadable
     - PDF:  attempted open with PyMuPDF (fitz)
     - DOCX: attempted extraction with docx2txt
     - TXT:  attempted UTF-8 / latin-1 read
"""

import io
import fitz          # PyMuPDF
import docx2txt


ALLOWED_EXTENSIONS = {"pdf", "docx", "txt"}
MAX_FILE_BYTES     = 10 * 1024 * 1024   # 10 MB


def _get_extension(filename: str) -> str:
    if "." not in filename:
        return ""
    return filename.rsplit(".", 1)[-1].lower()


def validate_resume_file(file_storage) -> tuple[bool, str]:
    """
    Validate a Werkzeug FileStorage object.

    Returns
    -------
    (True, "")           — file is valid
    (False, error_msg)   — file is invalid; error_msg explains why
    """

    # ── 1. Has filename ──────────────────────────────────────
    if not file_storage or not file_storage.filename:
        return False, "No file selected."

    ext = _get_extension(file_storage.filename)

    # ── 2. Allowed extension ─────────────────────────────────
    if ext not in ALLOWED_EXTENSIONS:
        return False, (
            f"Unsupported file type '.{ext}'. "
            "Please upload a PDF, DOCX, or TXT file."
        )

    # ── 3 & 4. Size check ────────────────────────────────────
    # Read into memory so we can inspect size AND pass bytes to validators
    file_storage.seek(0)
    data = file_storage.read()
    file_storage.seek(0)   # reset so Flask can stream it again if needed

    if len(data) == 0:
        return False, "The uploaded file is empty."

    if len(data) > MAX_FILE_BYTES:
        mb = len(data) / (1024 * 1024)
        return False, (
            f"File is too large ({mb:.1f} MB). "
            "Maximum allowed size is 10 MB."
        )

    # ── 5. Corruption / readability check ────────────────────
    if ext == "pdf":
        return _validate_pdf(data)

    if ext == "docx":
        return _validate_docx(data)

    if ext == "txt":
        return _validate_txt(data)

    return True, ""


# ─────────────────────────────────────────────────────────────
# Format-specific validators
# ─────────────────────────────────────────────────────────────

def _validate_pdf(data: bytes) -> tuple[bool, str]:
    try:
        doc = fitz.open(stream=data, filetype="pdf")
        page_count = doc.page_count
        doc.close()

        if page_count == 0:
            return False, "The PDF has no pages."

        return True, ""

    except fitz.EmptyFileError:
        return False, "The PDF file is empty or has no content."
    except Exception:
        return False, (
            "The PDF file appears to be corrupt or encrypted. "
            "Please try a different file."
        )


def _validate_docx(data: bytes) -> tuple[bool, str]:
    try:
        text = docx2txt.process(io.BytesIO(data))
        # docx2txt may return None or empty string for blank documents
        if text is None or len(text.strip()) == 0:
            return False, "The DOCX file contains no readable text."
        return True, ""
    except Exception:
        return False, (
            "The DOCX file appears to be corrupt. "
            "Please try a different file."
        )


def _validate_txt(data: bytes) -> tuple[bool, str]:
    for encoding in ("utf-8", "latin-1", "cp1252"):
        try:
            text = data.decode(encoding)
            if not text.strip():
                return False, "The text file is empty."
            return True, ""
        except UnicodeDecodeError:
            continue
    return False, (
        "The text file uses an unsupported encoding. "
        "Please save it as UTF-8 and try again."
    )
