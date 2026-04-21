import streamlit as st
import requests
import pandas as pd
import plotly.express as px

BASE_URL = "http://127.0.0.1:5000"

st.set_page_config(page_title="AI Study Planner", layout="wide")

# ---------------- SESSION ----------------
if "student_id" not in st.session_state:
    st.session_state.student_id = None


# ---------------- LOGIN / SIGNUP ----------------
def login_signup():
    st.title("📚 AI Study Planner")

    choice = st.radio("Choose", ["Login", "Signup"])

    if choice == "Signup":
        name = st.text_input("Name")
        email = st.text_input("Email")
        password = st.text_input("Password", type="password")

        if st.button("Create Account"):
            res = requests.post(f"{BASE_URL}/signup",
                                json={"name": name, "email": email, "password": password})
            st.success(res.json()["message"])

    if choice == "Login":
        email = st.text_input("Email")
        password = st.text_input("Password", type="password")

        if st.button("Login"):
            res = requests.post(f"{BASE_URL}/login",
                                json={"email": email, "password": password})
            data = res.json()

            if data["status"] == "success":
                st.session_state.student_id = data["student_id"]
                st.success("Logged in successfully")
                st.rerun()
            else:
                st.error("Invalid credentials")


# ---------------- DASHBOARD ----------------
def dashboard():
    st.header("📊 Dashboard")

    res = requests.get(f"{BASE_URL}/dashboard/{st.session_state.student_id}")
    data = res.json()

    col1, col2 = st.columns(2)
    col1.metric("Total Study Hours", data["total_hours"])
    col2.metric("Subjects Studied", data["subjects"])


# ---------------- ADD LOG ----------------
def add_log():
    st.header("➕ Add Study Log")

    subject = st.text_input("Subject")
    hours = st.number_input("Hours", min_value=1, max_value=10)

    if st.button("Add Log"):
        requests.post(f"{BASE_URL}/add_log",
                      json={
                          "student_id": st.session_state.student_id,
                          "subject": subject,
                          "hours": hours
                      })
        st.success("Log Added!")


# ---------------- ANALYTICS ----------------
def analytics():
    st.header("📈 Study Analytics")

    res = requests.get(f"{BASE_URL}/analytics/{st.session_state.student_id}")
    data = res.json()

    df = pd.DataFrame(data, columns=["Subject", "Hours"])
    fig = px.bar(df, x="Subject", y="Hours", title="Study Hours per Subject")
    st.plotly_chart(fig, use_container_width=True)


# ---------------- PLANNER ----------------
def planner():
    st.header("🗓️ Study Planner")

    res = requests.get(f"{BASE_URL}/planner/{st.session_state.student_id}")
    plan = res.json()

    for p in plan:
        st.info(f"📘 {p['subject']} → {p['task']} ({p['status']})")


# ---------------- BURNOUT ----------------
def burnout():
    st.header("⚠️ Burnout Check")

    res = requests.get(f"{BASE_URL}/burnout/{st.session_state.student_id}")
    data = res.json()

    if "warning" in data:
        st.error(data["warning"])
    else:
        st.success("You are studying in a balanced way!")


# ---------------- PROFILE ----------------
def profile():
    st.header("👤 Profile")

    res = requests.get(f"{BASE_URL}/profile/{st.session_state.student_id}")
    data = res.json()

    st.write("**Name:**", data["name"])
    st.write("**Email:**", data["email"])


# ---------------- MAIN APP ----------------
if st.session_state.student_id is None:
    login_signup()
else:
    menu = st.sidebar.selectbox(
        "Menu",
        ["Dashboard", "Add Log", "Analytics", "Planner", "Burnout", "Profile", "Logout"]
    )

    if menu == "Dashboard":
        dashboard()
    elif menu == "Add Log":
        add_log()
    elif menu == "Analytics":
        analytics()
    elif menu == "Planner":
        planner()
    elif menu == "Burnout":
        burnout()
    elif menu == "Profile":
        profile()
    elif menu == "Logout":
        st.session_state.student_id = None
        st.rerun()