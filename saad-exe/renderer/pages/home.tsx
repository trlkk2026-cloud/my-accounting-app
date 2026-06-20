import tkinter as tk
from tkinter import ttk, messagebox
import sqlite3
from datetime import datetime

# --- إعداد قاعدة البيانات وتجهيز الجداول الأساسية ---
def init_db():
    conn = sqlite3.connect("store_data.db")
    cursor = conn.cursor()
    # جدول المستخدمين والاعدادات
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS settings (
            username TEXT,
            password TEXT,
            bg_color TEXT
        )
    """)
    # جدول المخزن (الأصناف)
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS inventory (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            item_name TEXT UNIQUE,
            quantity INTEGER,
            price REAL
        )
    """)
    # جدول المبيعات والفواتير
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS sales (
            invoice_id TEXT,
            date TEXT,
            item_name TEXT,
            quantity INTEGER,
            total_price REAL
        )
    """)
    
    # حساب افتراضي أول مرة فقط
    cursor.execute("SELECT * FROM settings")
    if not cursor.fetchone():
        cursor.execute("INSERT INTO settings VALUES ('admin', '1234', '#f0f0f0')")
    
    conn.commit()
    conn.close()

# --- جلب الإعدادات الحالية ---
def get_settings():
    conn = sqlite3.connect("store_data.db")
    cursor = conn.cursor()
    cursor.execute("SELECT username, password, bg_color FROM settings")
    config = cursor.fetchone()
    conn.close()
    return config

init_db()

# --- نافذة تسجيل الدخول ---
class LoginWindow:
    def __init__(self, root):
        self.root = root
        self.root.title("تسجيل الدخول - نظام المبيعات")
        self.root.geometry("400x250")
        self.root.configure(bg="#2c3e50")
        
        # واجهة تسجيل الدخول
        tk.Label(root, text="اسم المستخدم:", fg="white", bg="#2c3e50", font=("Arial", 12)).pack(pady=10)
        self.username_entry = tk.Entry(root, font=("Arial", 12), justify="center")
        self.username_entry.pack()
        
        tk.Label(root, text="الرقم السري:", fg="white", bg="#2c3e50", font=("Arial", 12)).pack(pady=10)
        self.password_entry = tk.Entry(root, show="*", font=("Arial", 12), justify="center")
        self.password_entry.pack()
        
        tk.Button(root, text="دخول 🍏", command=self.login, bg="#27ae60", fg="white", font=("Arial", 12, "bold"), width=15).pack(pady=20)

    def login(self):
        user, pwd, bg = get_settings()
        if self.username_entry.get() == user and self.password_entry.get() == pwd:
            self.root.destroy()  # إغلاق شاشة الدخول
            main_app = tk.Tk()
            MainWindow(main_app, bg)
            main_app.mainloop()
        else:
            messagebox.showerror("خطأ", "اسم المستخدم أو الرقم السري غير صحيح!")

# --- النافذة الرئيسية للبرنامج ---
class MainWindow:
    def __init__(self, root, bg_color):
        self.root = root
        self.root.title("نظام إدارة المبيعات والمخازن الذكي")
        self.root.geometry("900x600")
        self.current_bg = bg_color
        self.root.configure(bg=self.current_bg)
        
        # إنشاء القوائم العلوية (Tabs) لتقسيم البرنامج
        self.notebook = ttk.Notebook(self.root)
        self.notebook.pack(fill="both", expand=True, padx=10, pady=10)
        
        # الفريمات الأساسية داخل التبويبات
        self.tab_sales = tk.Frame(self.notebook, bg=self.current_bg)
        self.tab_inventory = tk.Frame(self.notebook, bg=self.current_bg)
        self.tab_settings = tk.Frame(self.notebook, bg=self.current_bg)
        
        self.notebook.add(self.tab_sales, text="  فواتير ومبيعات 🍏  ")
        self.notebook.add(self.tab_inventory, text="  إدارة المخازن والأصناف 📦  ")
        self.notebook.add(self.tab_settings, text="  إعدادات النظام ⚙️  ")
        
        # تشغيل شاشات كل تبويب
        self.build_inventory_tab()
        self.build_sales_tab()
        self.build_settings_tab()

    # --- 1. شاشة المخازن والأصناف ---
    def build_inventory_tab(self):
        frame_input = tk.LabelFrame(self.tab_inventory, text=" إضافة وتعديل صنف ", font=("Arial", 11, "bold"), bg=self.current_bg)
        frame_input.pack(fill="x", padx=10, pady=10)
        
        tk.Label(frame_input, text="اسم الصنف:", bg=self.current_bg).grid(row=0, column=0, padx=5, pady=5)
        self.inv_name = tk.Entry(frame_input)
        self.inv_name.grid(row=0, column=1, padx=5, pady=5)
        
        tk.Label(frame_input, text="الكمية:", bg=self.current_bg).grid(row=0, column=2, padx=5, pady=5)
        self.inv_qty = tk.Entry(frame_input, width=10)
        self.inv_qty.grid(row=0, column=3, padx=5, pady=5)
        
        tk.Label(frame_input, text="سعر البيع:", bg=self.current_bg).grid(row=0, column=4, padx=5, pady=5)
        self.inv_price = tk.Entry(frame_input, width=10)
        self.inv_price.grid(row=0, column=5, padx=5, pady=5)
        
        tk.Button(frame_input, text="حفظ في المخزن", command=self.save_to_inventory, bg="#2980b9", fg="white").grid(row=0, column=6, padx=15, pady=5)
        
        # جدول عرض المخزون
        self.inv_tree = ttk.Treeview(self.tab_inventory, columns=("id", "name", "qty", "price"), show="headings")
        self.inv_tree.heading("id", text="كود الصنف")
        self.inv_tree.heading("name", text="اسم الصنف")
        self.inv_tree.heading("qty", text="الكمية المتاحة")
        self.inv_tree.heading("price", text="السعر")
        self.inv_tree.pack(fill="both", expand=True, padx=10, pady=10)
        
        self.load_inventory_data()

    def save_to_inventory(self):
        name = self.inv_name.get()
        qty = self.inv_qty.get()
        price = self.inv_price.get()
        
        if not name or not qty or not price:
            messagebox.showwarning("تنبيه", "يرجى ملء جميع الحقول")
            return
        
        conn = sqlite3.connect("store_data.db")
        cursor = conn.cursor()
        try:
            cursor.execute("INSERT OR REPLACE INTO inventory (item_name, quantity, price) VALUES (?, ?, ?)", (name, int(qty), float(price)))
            conn.commit()
            messagebox.showinfo("نجاح", "تم حفظ الصنف بنجاح!")
        except Exception as e:
            messagebox.showerror("خطأ", f"حدث خطأ أثناء الحفظ: {e}")
        finally:
            conn.close()
            self.load_inventory_data()
            self.update_sales_dropdown()

    def load_inventory_data(self):
        for row in self.inv_tree.get_children():
            self.inv_tree.delete(row)
        conn = sqlite3.connect("store_data.db")
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM inventory")
        for row in cursor.fetchall():
            self.inv_tree.insert("", "end", values=row)
        conn.close()

    # --- 2. شاشة فواتير المبيعات ---
    def build_sales_tab(self):
        frame_sales_input = tk.LabelFrame(self.tab_sales, text=" إنشاء فاتورة جديدة ", font=("Arial", 11, "bold"), bg=self.current_bg)
        frame_sales_input.pack(fill="x", padx=10, pady=10)
        
        tk.Label(frame_sales_input, text="اختر الصنف:", bg=self.current_bg).grid(row=0, column=0, padx=5, pady=5)
        self.sales_item_var = tk.StringVar()
        self.sales_dropdown = ttk.Combobox(frame_sales_input, textvariable=self.sales_item_var, state="readonly")
        self.sales_dropdown.grid(row=0, column=1, padx=5, pady=5)
        
        tk.Label(frame_sales_input, text="الكمية المطلوبة:", bg=self.current_bg).grid(row=0, column=2, padx=5, pady=5)
        self.sales_qty = tk.Entry(frame_sales_input, width=10)
        self.sales_qty.grid(row=0, column=3, padx=5, pady=5)
        
        tk.Button(frame_sales_input, text="إصدار الفاتورة 🍏", command=self.process_sale, bg="#27ae60", fg="white", font=("Arial", 10, "bold")).grid(row=0, column=4, padx=15, pady=5)
        
        # جدول عرض الفواتير والمبيعات السابقة
        self.sales_tree = ttk.Treeview(self.tab_sales, columns=("inv_id", "date", "name", "qty", "total"), show="headings")
        self.sales_tree.heading("inv_id", text="رقم الفاتورة")
        self.sales_tree.heading("date", text="التاريخ والوقت")
        self.sales_tree.heading("name", text="اسم الصنف")
        self.sales_tree.heading("qty", text="الكمية المباعة")
        self.sales_tree.heading("total", text="إجمالي الحساب")
        self.sales_tree.pack(fill="both", expand=True, padx=10, pady=10)
        
        self.update_sales_dropdown()
        self.load_sales_data()

    def update_sales_dropdown(self):
        conn = sqlite3.connect("store_data.db")
        cursor = conn.cursor()
        cursor.execute("SELECT item_name FROM inventory WHERE quantity > 0")
        items = [row[0] for row in cursor.fetchall()]
        self.sales_dropdown['values'] = items
        conn.close()

    def process_sale(self):
        selected_item = self.sales_item_var.get()
        qty_needed = self.sales_qty.get()
        
        if not selected_item or not qty_needed:
            messagebox.showwarning("تنبيه", "يرجى تحديد الصنف والكمية")
            return
        
        qty_needed = int(qty_needed)
        
        conn = sqlite3.connect("store_data.db")
        cursor = conn.cursor()
        cursor.execute("SELECT quantity, price FROM inventory WHERE item_name = ?", (selected_item,))
        item_data = cursor.fetchone()
        
        if item_data and item_data[0] >= qty_needed:
            current_qty, price = item_data
            new_qty = current_qty - qty_needed
            total_price = price * qty_needed
            invoice_num = f"INV-{datetime.now().strftime('%M%S')}"
            date_str = datetime.now().strftime("%Y-%m-%d %H:%M")
            
            # تحديث المخزن وتنزيل الكمية المباعة
            cursor.execute("UPDATE inventory SET quantity = ? WHERE item_name = ?", (new_qty, selected_item))
            # تسجيل الفاتورة
            cursor.execute("INSERT INTO sales VALUES (?, ?, ?, ?, ?)", (invoice_num, date_str, selected_item, qty_needed, total_price))
            conn.commit()
            