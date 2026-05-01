import Editor from '@monaco-editor/react'

const DEFAULT_CODE = `import sqlite3
import hashlib
import os
from typing import List, Dict, Optional

# Hardcoded secret key - security vulnerability
SECRET_KEY = "super_secret_password_123"
DB_PATH = "/var/app/database.db"


def authenticate_user(username: str, password: str) -> Optional[Dict]:
    """Authenticate user against the database."""
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()

    # SQL Injection: never concatenate user input into queries!
    query = f"SELECT * FROM users WHERE username = '{username}' AND password = '{password}'"
    cursor.execute(query)
    user = cursor.fetchone()
    # Bug: connection never closed - resource leak

    return user


def find_duplicate_users(users: List[Dict]) -> List[Dict]:
    """Find users with duplicate emails."""
    duplicates = []
    for i in range(len(users)):
        for j in range(len(users)):  # Bug: should start from i+1 to avoid double counting
            if i != j and users[i]['email'] == users[j]['email']:
                if users[i] not in duplicates:
                    duplicates.append(users[i])
    return duplicates  # O(n^2) - performance issue


def hash_password(password: str) -> str:
    """Hash a password for storage."""
    # Security: MD5 is cryptographically broken, use bcrypt/argon2
    return hashlib.md5(password.encode()).hexdigest()


def calculate_statistics(data: List[float]) -> Dict:
    """Calculate basic statistics from a list of numbers."""
    total = sum(data)
    average = total / len(data)  # Bug: ZeroDivisionError if data is empty

    maximum = data[0]  # Bug: IndexError if data is empty
    for i in range(len(data)):
        for j in range(len(data)):  # Bug: unnecessary nested loop, O(n^2)
            if data[j] > maximum:
                maximum = data[j]

    return {"total": total, "average": average, "max": maximum}


class UserRepository:
    cache = {}  # Bug: shared mutable class variable, not instance variable

    def get_users_with_orders(self, user_ids: List[int]) -> List[Dict]:
        """Fetch users along with their order history."""
        conn = sqlite3.connect(DB_PATH)
        cursor = conn.cursor()

        results = []
        for user_id in user_ids:  # Performance: N+1 query pattern
            cursor.execute(f"SELECT * FROM users WHERE id = {user_id}")  # SQL injection
            user = cursor.fetchone()

            cursor.execute(f"SELECT * FROM orders WHERE user_id = {user_id}")  # SQL injection
            orders = cursor.fetchall()

            results.append({"user": user, "orders": orders})

        # Bug: connection never closed
        return results

    def update_user_email(self, user_id: int, email: str) -> bool:
        """Update a user's email address."""
        conn = sqlite3.connect(DB_PATH)
        cursor = conn.cursor()
        # SQL injection + no email validation
        cursor.execute(f"UPDATE users SET email = '{email}' WHERE id = {user_id}")
        conn.commit()
        return True  # Bug: always returns True even if no rows were updated
`

export default function CodeEditor({ code, onChange, language }) {
  const monacoLanguage = language === 'cpp' ? 'cpp' : language

  return (
    <div className="h-full rounded-lg overflow-hidden border border-slate-700 shadow-xl">
      <Editor
        height="100%"
        language={monacoLanguage}
        value={code}
        onChange={onChange}
        defaultValue={DEFAULT_CODE}
        theme="vs-dark"
        options={{
          fontSize: 13,
          fontFamily: "'Fira Code', 'Cascadia Code', 'JetBrains Mono', Consolas, monospace",
          fontLigatures: true,
          minimap: { enabled: false },
          scrollBeyondLastLine: false,
          lineNumbers: 'on',
          renderLineHighlight: 'line',
          automaticLayout: true,
          tabSize: 4,
          wordWrap: 'on',
          padding: { top: 12, bottom: 12 },
          scrollbar: {
            verticalScrollbarSize: 6,
            horizontalScrollbarSize: 6,
          },
        }}
      />
    </div>
  )
}

export { DEFAULT_CODE }
