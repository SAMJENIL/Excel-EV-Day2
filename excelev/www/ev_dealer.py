import frappe
no_cache = 1

def get_context(context):
    context.no_cache = 1
    context.title = "Excel EV • Dealer"
    context.show_sidebar = False
    context.logged_in = frappe.session.user != "Guest"
