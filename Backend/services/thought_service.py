import random
from datetime import datetime
from database import execute_query

# Predefined list of motivational quotes
MOTIVATIONAL_QUOTES = [
    {"text": "The only way to do great work is to love what you do.", "author": "Steve Jobs"},
    {"text": "Believe you can and you're halfway there.", "author": "Theodore Roosevelt"},
    {"text": "It always seems impossible until it's done.", "author": "Nelson Mandela"},
    {"text": "The secret of getting ahead is getting started.", "author": "Mark Twain"},
    {"text": "Don't watch the clock; do what it does. Keep going.", "author": "Sam Levenson"},
    {"text": "Future depends on what you do today.", "author": "Mahatma Gandhi"},
    {"text": "Success is not final, failure is not fatal: it is the courage to continue that counts.", "author": "Winston Churchill"},
    {"text": "Your time is limited, so don't waste it living someone else's life.", "author": "Steve Jobs"},
    {"text": "Hardships often prepare ordinary people for an extraordinary destiny.", "author": "C.S. Lewis"},
    {"text": "Dream big and dare to fail.", "author": "Norman Vaughan"},
    {"text": "The mind is everything. What you think you become.", "author": "Buddha"},
    {"text": "Everything you've ever wanted is on the other side of fear.", "author": "George Addair"},
    {"text": "The best way to predict the future is to create it.", "author": "Peter Drucker"},
    {"text": "Success is walking from failure to failure with no loss of enthusiasm.", "author": "Winston Churchill"},
    {"text": "Don't be afraid to give up the good to go for the great.", "author": "John D. Rockefeller"},
    {"text": "Instruction ends in the schoolroom, but education ends only with life.", "author": "Frederick W. Robertson"},
    {"text": "Education is the most powerful weapon which you can use to change the world.", "author": "Nelson Mandela"},
    {"text": "The beautiful thing about learning is that no one can take it away from you.", "author": "B.B. King"},
    {"text": "Live as if you were to die tomorrow. Learn as if you were to live forever.", "author": "Mahatma Gandhi"},
    {"text": "The capacity to learn is a gift; the ability to learn is a skill; the willingness to learn is a choice.", "author": "Brian Herbert"}
]

def get_thought_of_the_day(student_id=None):
    """
    Retrieves a personalized thought for the student.
    Uses student_id and date to pick a stable but unique quote.
    """
    import hashlib
    today_str = datetime.now().strftime("%Y-%m-%d")
    
    # Create a unique key for the student + day
    seed_str = f"{student_id}-{today_str}" if student_id else today_str
    
    # Generate a stable index using MD5 hash
    hash_val = int(hashlib.md5(seed_str.encode()).hexdigest(), 16)
    quote_index = hash_val % len(MOTIVATIONAL_QUOTES)
    
    thought = MOTIVATIONAL_QUOTES[quote_index]
    
    return {
        "date": today_str,
        "thought_text": thought['text'],
        "author": thought['author']
    }
