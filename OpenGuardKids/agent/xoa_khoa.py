import sqlite3, os
c = sqlite3.connect(os.path.join(os.environ["OGK_HOME"], "agent.db"))
c.execute("update kv set v='false' where k='force_lock'")
c.execute("delete from usage")
c.commit()
print("Da xoa trang thai khoa va bo dem gio")
