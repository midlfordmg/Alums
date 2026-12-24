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
            username TEXT NOT NULL UNIQUE,
            password TEXT NOT NULL,
            display_name TEXT NOT NULL,
            avatar TEXT DEFAULT "/static/avatars/default.png",
            bot_api TEXT,
            timezone TEXT DEFAULT "Europe/Moscow"
            )
        ''')
        c.execute('''
        CREATE TABLE IF NOT EXISTS channels (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            owner_id INTEGER NOT NULL,
            channel_id INTEGER NOT NULL,
            channel_link TEXT,
            channel_name TEXT,
            channel_avatar TEXT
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

@app.context_processor
def myself_data():
    user = session.get('user_id')
    if not user:
        return {}

    with sqlite3.connect('database.db') as conn:
        c = conn.cursor()
        c.execute("""
            SELECT username, display_name, avatar
            from users
            WHERE id = ?
            """, (user,))
        username, display_name, avatar = c.fetchone()
        return {
            "myself": {
                "username": username,
                "display_name": display_name,
                "avatar": avatar
            }
        }

#authorization block
@app.route('/register', methods=['POST'])
def register():
    data = request.json
    username = data.get('username')
    password = data.get('password')
    display_name = data.get('display_name')

    if not username or not password or not display_name:
        return jsonify({"status": "error", "message": "Missing one of parameters"}), 400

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
        return jsonify({"status": "error", "message": "User with this username already exists"}), 400

@app.route('/login', methods=['POST'])
def login():
    data = request.json
    username = data.get('username')
    password = data.get('password')
    if not username or not password:
        return jsonify({"status": "error", "message": "Missing login or password"}), 400

    with sqlite3.connect('database.db') as conn:
        c = conn.cursor()
        c.execute('''
        SELECT id, password
        FROM users
        WHERE username = ?
        ''', (username,))
        row = c.fetchone()
    if not row:
        return jsonify({"status": "error", "message": "User with this username doesn't exist"}), 404

    user_id, hashed = row
    if bcrypt.checkpw(password.encode(), hashed):
        session['user_id'] = user_id
        return jsonify({"status": "success login"}), 200
    else:
        return jsonify({"status": "error", "message": "Invalid password"}), 401

@app.route('/logout', methods=['POST'])
def logout():
    session.pop('user_id')
    return jsonify({"status": "success"}), 200


#render templates block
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

@app.route('/get_settings', methods=['GET'])
def get_settings():
    user_id = session.get('user_id')
    if not user_id:
        return jsonify({"error": "Unauthorized"}), 401
    with sqlite3.connect('database.db') as conn:
        c = conn.cursor()
        c.execute('''
        SELECT display_name, bot_api, timezone
        FROM users
        WHERE id = ?
        ''', (user_id,))
    display_name, bot_api, timezone = c.fetchone()
    return jsonify({
        "display_name": display_name,
        "bot_api": bot_api,
        "timezone": timezone
    })

@app.route('/save_settings', methods=['POST'])
def save_settings():
    data = request.json
    user_id = session.get('user_id')
    bot_api = data.get('botAPI')
    display_name = data.get('displayName')
    timezone = data.get('timezone')
    if not display_name or not timezone:
        return jsonify({"error": "Missing parameters", "message": "Display name missing"}), 400
    if not bot_api:
        bot_api = ""
    with sqlite3.connect('database.db') as conn:
        c = conn.cursor()
        c.execute('''
        UPDATE users
        SET display_name = ?, bot_api = ?, timezone = ?
        WHERE id = ?
        ''', (display_name, bot_api, timezone, user_id))
    return jsonify({"status": "success", "message": "Success!"}), 200

if __name__ == '__main__':
    Flask.run(app, host='0.0.0.0', debug=True)