from flask import request, Flask, jsonify, send_from_directory, session, render_template, redirect
import sqlite3
import time
import bcrypt

app = Flask(__name__)
app.secret_key = '3n72z6cbVMjbFPPfXrPkv5fmyOVON7SgzVwe7MmcLwyvroImjbVAEec6g3kar3f6'

def init_db():
    with sqlite3.connect('database.db') as conn:
        c = conn.cursor()
        c.execute('''
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT NOT NULL,
            password TEXT NOT NULL,
            display_name TEXT NOT NULL,
            avatar_url TEXT DEFAULT "/static/avatars/default.png",
            bot_api TEXT,
            timestamp TEXT DEFAULT "Europe/Moscow"
            )
        ''')
        c.execute('''
        CREATE TABLE IF NOT EXISTS channels (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            owner_id INTEGER NOT NULL,
            channel_id INTEGER NOT NULL,
            channel_link TEXT,
            channel_name TEXT,
            channel_avatar_url TEXT
            )
        ''')
        c.execute('''
        CREATE TABLE IF NOT EXISTS posts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            month INTEGER NOT NULL,
            day INTEGER NOT NULL,
            hour INTEGER NOT NULL,
            unix_time INTEGER NOT NULL,
            destination_id INTEGER NOT NULL,
            text TEXT,
            photo TEXT NOT NULL,
            photo_2 TEXT,
            photo_3 TEXT,
            photo_4 TEXT,
            photo_5 TEXT,
            photo_6 TEXT,
            photo_7 TEXT,
            photo_8 TEXT,
            photo_9 TEXT,
            photo_10 TEXT
            )
        ''')
init_db()

#autorization block
@app.route('/register', methods=['POST'])
def register():
    data = request.json
    username = data.get('username')
    password = data.get('password')
    display_name = data.get('display_name')

    if not username or not password or not display_name:
        return jsonify({"status": "error", "message": "all parameters is required"}), 400

    hashed = bcrypt.hashpw(password.encode(), bcrypt.gensalt())

    try:
        with sqlite3.connect('database.db') as conn:
            c = conn.cursor()
            c.execute('''
            INSERT INTO users (username, password, display_name)
            VALUES (?, ?, ?)
            ''', (username, hashed, display_name))
            user_id = c.lastrowid

        return jsonify({"status": "success register", "id": user_id}), 200
    except sqlite3.IntegrityError:
        return jsonify({"status": "error", "message": "user already exists"}), 400

@app.route('/login', methods=['POST'])
def login():
    data = request.json
    username = data.get('username')
    password = data.get('password')
    if not username or not password:
        return jsonify({"status": "error", "message": "all parameters is required"}), 400

    with sqlite3.connect('database.db') as conn:
        c = conn.cursor()
        c.execute('''
        SELECT id, password
        FROM users
        WHERE username = ?
        ''', (username,))
        row = c.fetchone()
    if not row:
        return jsonify({"status": "error", "message": "user does not exist"}), 404

    user_id, hashed = row
    if bcrypt.checkpw(password.encode(), hashed):
        session['user_id'] = user_id
        return jsonify({"status": "success login"}), 200
    else:
        return jsonify({"status": "error", "message": "Invalid password"}), 401


@app.route('/')
def index():
    if not session.get('user_id'):
        return redirect('/login_page')

    return render_template("index.html")

@app.route('/login_page')
def login_page():
    if session.get('user_id'):
        return redirect('/')
    return render_template("login.html")

@app.route('/register_page')
def register_page():
    if session.get('user_id'):
        return redirect('/')
    return render_template("register.html")

if __name__ == '__main__':
    Flask.run(app, host='0.0.0.0', port=5000, allow_unsafe_werkzeug=True)