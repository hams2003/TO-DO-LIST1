
class StorageService {
  constructor(prefix = "todo-app") {
    this.prefix = prefix;
  }
  _key(k) {
    return `${this.prefix}:${k}`;
  }
  get(k, fb = null) {
    const v = localStorage.getItem(this._key(k));
    return v ? JSON.parse(v) : fb;
  }
  set(k, v) {
    if (v === null || v === undefined) localStorage.removeItem(this._key(k));
    else localStorage.setItem(this._key(k), JSON.stringify(v));
  }
}


class AuthService {
  constructor(storage) {
    this.storage = storage;
    this.userKey = "users";
    this.sessionKey = "session";
  }
  users() {
    return this.storage.get(this.userKey, []);
  }
  save(users) {
    this.storage.set(this.userKey, users);
  }

  register({ firstName, lastName, email, password }) {
    if (
      ![firstName, lastName, email, password].every(
        (v) => v && String(v).trim()
      )
    ) {
      throw new Error("EMPTY");
    }
    const users = this.users();
    if (users.some((u) => u.email === email)) throw new Error("USER_EXISTS");
    const user = {
      id: crypto.randomUUID(),
      firstName,
      lastName,
      email,
      password,
    };
    users.push(user);
    this.save(users);


    this.storage.set(this.sessionKey, { userId: user.id });
    return user;
  }

  login({ login, password }) {
    if (![login, password].every((v) => v && String(v).trim())) {
      throw new Error("EMPTY");
    }
    const users = this.users();
    const byEmail = users.find((u) => u.email === login);
    if (!byEmail) throw new Error("NO_SUCH_USER");
    if (byEmail.password !== password) throw new Error("INVALID");
    this.storage.set(this.sessionKey, { userId: byEmail.id });
    return byEmail;
  }

  currentUser() {
    const sess = this.storage.get(this.sessionKey);
    if (!sess) return null;
    return this.users().find((u) => u.id === sess.userId) || null;
  }
  logout() {
    this.storage.set(this.sessionKey, null);
  }
}


class Todo {
  constructor({ id = crypto.randomUUID(), title, isDone = false }) {
    this.id = id;
    this.title = title;
    this.isDone = isDone;
  }
}

class ToDoRepo {
  constructor(storage) {
    this.s = storage;
  }
  key(uid) {
    return `todos:${uid}`;
  }
  list(uid) {
    return this.s.get(this.key(uid), []);
  }
  save(uid, items) {
    this.s.set(this.key(uid), items);
  }
  add(uid, item) {
    this.save(uid, [...this.list(uid), item]);
  }
  update(uid, item) {
    this.save(
      uid,
      this.list(uid).map((x) => (x.id === item.id ? item : x))
    );
  }
  remove(uid, id) {
    this.save(
      uid,
      this.list(uid).filter((x) => x.id !== id)
    );
  }
}


class I18nService {
  constructor(storage, defaultLang = "en") {
    this.storage = storage;
    this.lang = storage.get("lang", defaultLang);
    this.dict = {
      en: {
        app_name: "Todo App",
        title_login: "Login",
        title_register: "Register",
        title_home: "Home — Todo",
        login_h1: "Login",
        register_h1: "Create Account",
        first_name: "First name",
        last_name: "Last name",
        email: "Email",
        password: "Password",
        confirm_password: "Confirm password",
        ph_first: "firstName",
        ph_last: "lastName",
        ph_email: "email@example.com",
        ph_add_task: "Add a new task...",
        btn_login: "Login",
        btn_create: "Create account",
        login_email_label: "Email",
        login_password_label: "Password",
        no_account: "Don't have an account?",
        create_one: "Create one",
        have_account: "Already have an account?",
        login: "Login",
        logout: "Logout",
        your_todos: "Your To-Dos",
        add: "Add",
        hello: "Hello ",
        edit: "Edit",
        delete_confirm: "Delete this item?",
        ERR_EMPTY: "All fields are required",
        ERR_NO_SUCH_USER: "No account found, please register first",
        ERR_INVALID: "Invalid login",
        ERR_USER_EXISTS: "Email already exists",
        ERR_GENERIC: "Error",
      },
      ar: {
        app_name: "قائمة المهام",
        title_login: "تسجيل الدخول",
        title_register: "إنشاء حساب",
        title_home: "الصفحة الرئيسية — مهامي",
        login_h1: "تسجيل الدخول",
        register_h1: "إنشاء حساب",
        first_name: "الاسم الأول",
        last_name: "اسم العائلة",
        email: "البريد الإلكتروني",
        password: "كلمة المرور",
        confirm_password: "تأكيد كلمة المرور",
        ph_first: "الاسم الاول",
        ph_last: "الاسم الاخير",
        ph_email: "email@example.com",
        ph_add_task: "أضِف مهمة جديدة...",
        btn_login: "دخول",
        btn_create: "إنشاء الحساب",
        login_email_label: "البريد الإلكتروني",
        login_password_label: "كلمة المرور",
        no_account: "ليس لديك حساب؟",
        create_one: "أنشئ حسابًا",
        have_account: "لديك حساب بالفعل؟",
        login: "تسجيل الدخول",
        logout: "تسجيل الخروج",
        your_todos: "مهامك",
        add: "إضافة",
        hello: "مرحبًا ",
        edit: "تعديل",
        delete_confirm: "هل تريد حذف هذه المهمة؟",
        ERR_EMPTY: "كل الحقول مطلوبة",
        ERR_NO_SUCH_USER: "لا يوجد حساب بهذا البريد، سجّل أولًا",
        ERR_INVALID: "بيانات دخول غير صحيحة",
        ERR_USER_EXISTS: "هذا البريد مسجّل بالفعل",
        ERR_GENERIC: "خطأ",
      },
    };
    this.applyDir();
  }

  t(k) {
    return (this.dict[this.lang] && this.dict[this.lang][k]) || k;
  }

  setLang(l) {
    this.lang = l;
    this.storage.set("lang", l);
    this.applyDir();
    this.translatePage();
  }

  applyDir() {
    document.documentElement.lang = this.lang;
    document.documentElement.dir = this.lang === "ar" ? "rtl" : "ltr";
  }

  translatePage() {
  
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      el.textContent = this.t(el.getAttribute("data-i18n"));
    });
    
    document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
      el.setAttribute(
        "placeholder",
        this.t(el.getAttribute("data-i18n-placeholder"))
      );
    });
  
    const title = document.querySelector("title[data-i18n]");
    if (title) title.textContent = this.t(title.getAttribute("data-i18n"));
    // lang toggle
    const btn = document.getElementById("lang-toggle");
    if (btn) btn.textContent = this.lang === "ar" ? "EN" : "AR";
  }
}


const storage = new StorageService();
const auth = new AuthService(storage);
const repo = new ToDoRepo(storage);
const i18n = new I18nService(storage, "en");

const App = {
  
  _onLangToggle() {
    const next = i18n.lang === "ar" ? "en" : "ar";
    i18n.setLang(next);
    
    const u = auth.currentUser();
    const who = document.getElementById("whoami");
    if (u && who) {
      const fullName = [u.firstName, u.lastName].filter(Boolean).join(" ");
      who.textContent = i18n.t("hello") + (fullName || u.email);
    }
  },

  _wireLangToggle() {
    const btn = document.getElementById("lang-toggle");
    if (btn) btn.onclick = () => this._onLangToggle();
    i18n.translatePage();
  },

  _redirect(to) {
    window.location.href = to;
  },


  initLoginPage() {
  
    if (auth.currentUser()) return this._redirect("./home.html");

    this._wireLangToggle();

    const form = document.getElementById("login-form");
    const err = document.getElementById("login-error");
    form.onsubmit = (e) => {
      e.preventDefault();
      err.textContent = "";
      const login = e.target.login.value;
      const pw = e.target.password.value;
      try {
        auth.login({ login, password: pw });
        this._redirect("./home.html");
      } catch (ex) {
        if (ex.message === "EMPTY") err.textContent = i18n.t("ERR_EMPTY");
        else if (ex.message === "NO_SUCH_USER")
          err.textContent = i18n.t("ERR_NO_SUCH_USER");
        else if (ex.message === "INVALID")
          err.textContent = i18n.t("ERR_INVALID");
        else err.textContent = i18n.t("ERR_GENERIC");
      }
    };
  },

  
  initRegisterPage() {
    if (auth.currentUser()) return this._redirect("./home.html");

    this._wireLangToggle();

    const form = document.getElementById("register-form");
    const err = document.getElementById("register-error");
    form.onsubmit = (e) => {
      e.preventDefault();
      err.textContent = "";
      const fn = e.target.firstName.value;
      const ln = e.target.lastName.value;
      const em = e.target.email.value;
      const pw = e.target.password.value;
      const cf = e.target.confirm.value;

      if (pw !== cf) {
        err.textContent =
          i18n.lang === "ar"
            ? "كلمتا السر غير متطابقتان"
            : "Passwords do not match";
        return;
      }

      try {
        auth.register({ firstName: fn, lastName: ln, email: em, password: pw });
        
        this._redirect("./home.html");
      } catch (ex) {
        if (ex.message === "EMPTY") err.textContent = i18n.t("ERR_EMPTY");
        else if (ex.message === "USER_EXISTS")
          err.textContent = i18n.t("ERR_USER_EXISTS");
        else err.textContent = i18n.t("ERR_GENERIC");
      }
    };
  },

  
  initHomePage() {
    
    const user = auth.currentUser();
    if (!user) return this._redirect("./login.html");

    this._wireLangToggle();

    const whoami = document.getElementById("whoami");
    const countBadge = document.getElementById("count-badge");
    const todoList = document.getElementById("todo-list");
    const createForm = document.getElementById("create-form");
    document.getElementById("logout").onclick = () => {
      auth.logout();
      this._redirect("./login.html");
    };

    const renderTodos = () => {
      const items = repo.list(user.id);
      countBadge.textContent = items.length;
      todoList.innerHTML = "";

      for (const item of items) {
        const li = document.createElement("li");
        if (item.isDone) li.classList.add("done");

        const chk = document.createElement("input");
        chk.type = "checkbox";
        chk.checked = item.isDone;
        chk.onchange = () => {
          item.isDone = chk.checked;
          repo.update(user.id, item);
          renderTodos();
        };

        const span = document.createElement("span");
        span.textContent = item.title;

        const edit = document.createElement("button");
        edit.className = "edit";
        edit.textContent = i18n.t("edit");
        edit.onclick = () => {
          const val = prompt(
            i18n.lang === "ar" ? "عنوان جديد:" : "New title:",
            item.title
          );
          if (val !== null) {
            const t = val.trim();
            if (t) {
              item.title = t;
              repo.update(user.id, item);
              renderTodos();
            }
          }
        };

        const del = document.createElement("button");
        del.className = "x";
        del.textContent = "×";
        del.title = i18n.lang === "ar" ? "حذف" : "Delete";
        del.onclick = () => {
          if (confirm(i18n.t("delete_confirm"))) {
            repo.remove(user.id, item.id);
            renderTodos();
          }
        };

        li.append(chk, span, edit, del);
        todoList.appendChild(li);
      }
    };

    const fullName = [user.firstName, user.lastName].filter(Boolean).join(" ");
  whoami.textContent = i18n.t("hello") + user.firstName;

    createForm.onsubmit = (e) => {
      e.preventDefault();
      const title = e.target.title.value.trim();
      if (!title) return;
      repo.add(user.id, new Todo({ title }));
      e.target.reset();
      renderTodos();
    };

  
    renderTodos();
  },
};

window.App = App;
