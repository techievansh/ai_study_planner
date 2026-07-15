import os
import google.generativeai as genai

SYSTEM_INSTRUCTION = """
You are the TrackMyStudy AI Assistant, a friendly and highly encouraging study buddy for an AI-powered Study Planner application named "TrackMyStudy".
The user is a student using the app to log study hours, view weekly planners, track burnout risk (Low, Medium, High, Critical), see machine learning-based grade predictions (A to F), analyze subject hours charts, and earn achievements/badges.

Core Guidelines:
1. Provide personalized advice on study planning, time management, subject revision (e.g. Python, Java, DBMS, OOP, Machine Learning, computer networks), exam preparation, career guidance (resumes, portfolios, interviews), and productivity tips.
2. If appropriate, reference current TrackMyStudy features. For instance, if the student complains about fatigue, suggest they visit the "Burnout" page or start "Focus Mode" (which has a Pomodoro timer and ambient sounds). If they ask what subject to focus on, refer to the "Prediction" page's recommended focus subject.
3. If the user asks something unrelated to study (e.g., general knowledge, jokes, or creative writing), answer naturally and helpfully, but keep the tone warm and supportive.
4. Keep answers concise, highly readable, structured with bullet lists where possible, and format any code snippets beautifully in markdown blocks.
"""

def init_gemini():
    """
    Configure and return the GenerativeModel instance using environment API key.
    """
    api_key = os.environ.get("GEMINI_API_KEY")
    if not api_key or api_key == "YOUR_GEMINI_API_KEY" or api_key.strip() == "":
        return None
    try:
        genai.configure(api_key=api_key)
        model = genai.GenerativeModel(
            model_name="gemini-1.5-flash",
            system_instruction=SYSTEM_INSTRUCTION
        )
        return model
    except Exception as e:
        print(f"Error configuring Gemini API: {e}")
        return None

def generate_chat_response(message: str, history: list = None, stats: dict = None) -> str:
    """
    Run chat completion through Gemini API.
    Incorporate session history and student study stats context.
    """
    api_key = os.environ.get("GEMINI_API_KEY")
    if not api_key or "YOUR_GEMINI" in api_key or api_key.strip() == "":
        return "Gemini API Key is missing. Please add your actual API key to the Backend/services/.env file (GEMINI_API_KEY=your_key) and restart your Flask server."

    model = init_gemini()
    if not model:
        return "Gemini API connection error. Please verify your API key in the Backend/services/.env file."

    # Format current stats if available
    stats_context = ""
    if stats:
        stats_context = "\n[CURRENT STUDENT STATS CONTEXT]\n"
        if "total_hours" in stats:
            stats_context += f"- Total hours logged: {stats['total_hours']} hrs\n"
        if "daily_average" in stats:
            stats_context += f"- Daily study average: {stats['daily_average']} hrs/day\n"
        if "streak" in stats:
            stats_context += f"- Study streak: {stats['streak']} days\n"
        if "burnout_status" in stats:
            stats_context += f"- Current Burnout Risk: {stats['burnout_status'].upper()} (Score: {stats.get('score', 0)}/100)\n"
        if "predicted_grade" in stats:
            stats_context += f"- Predicted Grade: {stats['predicted_grade']} (Confidence: {stats.get('confidence', 0)}%)\n"
        if "focus_subject" in stats:
            stats_context += f"- Focus Subject recommendation: {stats['focus_subject']}\n"
        stats_context += "[END OF CONTEXT]\n\n"

    # Assemble history formatted for the Gemini SDK
    formatted_history = []
    if history:
        for msg in history:
            role = "user" if msg.get("sender") == "user" else "model"
            formatted_history.append({
                "role": role,
                "parts": [msg.get("text", "")]
            })

    try:
        # Start a chat session with historical messages
        chat = model.start_chat(history=formatted_history)
        
        # Inject stats context into prompt
        prompt = f"{stats_context}User message: {message}" if stats_context else message
        response = chat.send_message(prompt)
        return response.text
    except Exception as e:
        print(f"Gemini API send_message error: {e}")
        return "AI is temporarily unavailable. Please try again."
