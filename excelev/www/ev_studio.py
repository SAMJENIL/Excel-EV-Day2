import frappe

no_cache = 1


def get_context(context):
    context.no_cache = 1
    context.logged_in = frappe.session.user != "Guest"
    context.title = "Excel EV | Build your scooter"
