"""Rules shared by the web page and document controllers."""
from calendar import monthrange
from datetime import date

PARTS = {"Battery": "BAT", "Motor": "MOT", "Controller": "CON"}
MODELS = ("EV-CITY", "EV-PRIME")


def expiry(start, months):
    if not 1 <= months <= 240:
        raise ValueError("Set warranty months between 1 and 240")
    year, month = divmod(start.year * 12 + start.month - 1 + months, 12)
    day = min(start.day, monthrange(year, month + 1)[1])
    return date(year, month + 1, day)


def sale_error(delivery, sale, today):
    if sale < delivery:
        return "Retail date cannot precede dealer delivery"
    if sale > today:
        return "Retail date cannot be in the future"


def service_error(current, old, new, previous_date, service_date, today, end, kind):
    if not current or current != old:
        return "Installed component changed. Reload the registration."
    if old == new:
        return "Select a different replacement serial"
    if not previous_date <= service_date <= today:
        return "Check the service date against the last event and today"
    if kind == "Warranty" and service_date > end:
        return "Coverage expired. Review chargeable service."
