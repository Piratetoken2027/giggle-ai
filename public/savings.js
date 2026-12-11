(async () => {
  "use strict";

  const old = document.getElementById("savings-tracker");
  if (!old || document.getElementById("giglet-goals")) return;

  old.hidden = true;

  const { getVerifiedUser } = await import("/auth.js");
  const user = await getVerifiedUser();

  if (!user) return;

  const KEY = `giglet-savings-goals-v2-${user.uid}`;
  const OLD_KEY = `giglet-savings-goal-${user.uid}`;
  const MAX = 100000000000;

  const money = n => new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD"
  }).format(n / 100);

  const cents = n => Math.round(Number(n) * 100);

  const validMoney = (n, min = 0) =>
    Number.isSafeInteger(n) && n >= min && n <= MAX;

  const dateString = d => [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0")
  ].join("-");

  const today = () => dateString(new Date());

  const dayNumber = value =>
    Date.parse(value + "T00:00:00Z") / 86400000;

  const validDate = value =>
    typeof value === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(dayNumber(value));

  const id = () => crypto.randomUUID();

  let goals = [];
  let storageIssue = false;

  try {
    const stored = localStorage.getItem(KEY);

    if (stored !== null) {
      const parsed = JSON.parse(stored);

      if (Array.isArray(parsed)) {
        goals = parsed.filter(g =>
          g &&
          typeof g.id === "string" &&
          typeof g.name === "string" &&
          validMoney(g.target, 1) &&
          validMoney(g.saved) &&
          validDate(g.deadline)
        );
      }
    } else {
      const prior = JSON.parse(localStorage.getItem(OLD_KEY));

      if (
        prior &&
        validMoney(cents(prior.goal), 1) &&
        validMoney(cents(prior.saved)) &&
        Number.isInteger(Number(prior.weeks)) &&
        Number(prior.weeks) >= 1 &&
        Number(prior.weeks) <= 5200
      ) {
        const deadline = new Date();
        deadline.setDate(
          deadline.getDate() + Number(prior.weeks) * 7
        );

        goals = [{
          id: id(),
          name: "My savings goal",
          target: cents(prior.goal),
          saved: cents(prior.saved),
          deadline: dateString(deadline)
        }];

        localStorage.setItem(KEY, JSON.stringify(goals));
      }
    }
  } catch {
    storageIssue = true;
  }

  const style = document.createElement("style");

  style.textContent = `
    #giglet-goals {
      margin-top: 24px;
      padding: 24px;
      border: 1px solid var(--border);
      border-radius: 20px;
      background: var(--surface);
    }

    #giglet-goals h2 {
      margin: 0 0 8px;
    }

    #giglet-goals .gg-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 12px;
    }

    #giglet-goals .gg-form {
      display: grid;
      gap: 12px;
      margin-top: 20px;
      padding: 16px;
      border: 1px solid var(--border);
      border-radius: 16px;
      background: var(--background);
    }

    #giglet-goals label {
      display: grid;
      gap: 6px;
      font-size: 14px;
      font-weight: 600;
    }

    #giglet-goals input {
      width: 100%;
      min-width: 0;
      padding: 12px;
      border: 1px solid var(--border);
      border-radius: 10px;
      background: var(--surface);
      color: var(--text);
    }

    #giglet-goals .gg-list {
      display: grid;
      gap: 16px;
      margin: 20px 0;
    }

    #giglet-goals .gg-card {
      display: grid;
      gap: 12px;
      padding: 18px;
      border: 1px solid var(--border);
      border-radius: 16px;
      overflow-wrap: anywhere;
    }

    #giglet-goals .gg-badge {
      padding: 6px 10px;
      border-radius: 20px;
      background: var(--highlight);
      color: var(--accent);
      font-size: 12px;
      font-weight: 700;
    }

    #giglet-goals .gg-total {
      font-size: 26px;
      font-weight: 800;
      color: #F58220;
    }

    #giglet-goals progress {
      width: 100%;
      height: 14px;
      border: none;
      border-radius: 20px;
      overflow: hidden;
      accent-color: #F58220;
    }

    #giglet-goals progress::-webkit-progress-bar {
      background: var(--border);
    }

    #giglet-goals progress::-webkit-progress-value {
      background: #F58220;
      border-radius: 20px;
    }

    #giglet-goals .gg-add {
      display: flex;
      align-items: end;
      gap: 8px;
      flex-wrap: wrap;
    }

    #giglet-goals .gg-add label {
      flex: 1;
      min-width: 112px;
    }

    #giglet-goals .gg-secondary {
      padding: 10px 12px;
      border: 1px solid var(--border);
      border-radius: 10px;
      background: var(--surface);
      color: var(--text);
    }

    #giglet-goals .gg-complete {
      padding: 12px;
      border-radius: 12px;
      background: var(--highlight);
      color: var(--accent);
      font-weight: 700;
    }

    #giglet-goals .gg-empty {
      padding: 28px 12px;
      text-align: center;
      border: 1px dashed var(--border);
      border-radius: 14px;
      color: var(--muted);
    }

    #giglet-goals [hidden] {
      display: none !important;
    }
  `;

  document.head.appendChild(style);

  const root = document.createElement("section");
  root.id = "giglet-goals";

  root.innerHTML = `
    <div class="eyebrow">YOUR MONEY GOALS</div>

    <div class="gg-row">
      <div>
        <h2>My savings goals</h2>
        <p class="muted">Small steps. Big goals.</p>
      </div>

      <button type="button" class="primary-button" id="gg-new">
        + New goal
      </button>
    </div>

    <form id="gg-create" class="gg-form" hidden>

      <label>
        Goal name
        <input name="goalName" maxlength="60"
          placeholder="New phone" required>
      </label>

      <label>
        Target amount ($)
        <input name="target" type="number"
          min="0.01" max="1000000000"
          step="0.01" required>
      </label>

      <label>
        Already saved ($)
        <input name="saved" type="number"
          min="0" max="1000000000"
          step="0.01" value="0" required>
      </label>

      <label>
        Goal deadline
        <input name="deadline" type="date" required>
      </label>

      <button type="submit" class="primary-button">
        Create goal
      </button>

      <button type="button" id="gg-cancel" class="gg-secondary">
        Cancel
      </button>

    </form>

    <div id="gg-list" class="gg-list"></div>

    <p id="gg-status" class="muted" role="status"></p>

    <p class="muted">
      Goals are stored on this browser only.
      Never share banking credentials.
    </p>
  `;

  old.replaceWith(root);

  const form = root.querySelector("#gg-create");
  const list = root.querySelector("#gg-list");
  const status = root.querySelector("#gg-status");

  if (storageIssue) {
    status.textContent = "Saved goals could not be loaded.";
  }

  function save(message) {
    try {
      localStorage.setItem(KEY, JSON.stringify(goals));
      status.textContent = message;
    } catch {
      status.textContent =
        message + " Changes could not be saved on this device.";
    }
  }

  root.querySelector("#gg-new").addEventListener("click", () => {
    form.hidden = !form.hidden;
    form.elements.deadline.min = today();

    if (!form.hidden) {
      form.elements.goalName.focus();
    }
  });

  root.querySelector("#gg-cancel").addEventListener("click", () => {
    form.hidden = true;
  });

  form.addEventListener("submit", event => {
    event.preventDefault();

    const name = form.elements.goalName.value.trim();
    const target = cents(form.elements.target.value);
    const saved = cents(form.elements.saved.value);
    const deadline = form.elements.deadline.value;

    if (
      !name ||
      !validMoney(target, 1) ||
      !validMoney(saved) ||
      !validDate(deadline) ||
      dayNumber(deadline) < dayNumber(today())
    ) {
      status.textContent = "Please enter valid goal details.";
      return;
    }

    if (goals.length >= 30) {
      status.textContent = "You have reached the limit of 30 goals.";
      return;
    }

    goals.push({
      id: id(),
      name,
      target,
      saved,
      deadline
    });

    save(saved >= target ? "Goal reached!" : "New goal saved!");

    form.reset();
    form.hidden = true;

    render();

    if (saved >= target) celebrate();
  });

  function render() {
    list.replaceChildren();

    if (!goals.length) {
      const empty = document.createElement("div");
      empty.className = "gg-empty";
      empty.textContent =
        "Every big goal starts with a small step. Create your first goal!";
      list.appendChild(empty);
      return;
    }

    goals.forEach(goal => {

      const remaining = Math.max(0, goal.target - goal.saved);
      const completed = remaining === 0;

      const percent = completed ? 100 :
        Math.min(99, Math.floor(goal.saved / goal.target * 100));

      const days =
        dayNumber(goal.deadline) - dayNumber(today());

      const card = document.createElement("article");
      card.className = "gg-card";

      card.innerHTML = `
        <div class="gg-row">
          <strong class="gg-name"></strong>
          <span class="gg-badge"></span>
        </div>

        <div class="gg-row">
          <span class="gg-total"></span>
          <span class="muted gg-target"></span>
        </div>

        <progress max="100"></progress>

        <p class="muted gg-deadline"></p>

        <p class="gg-plan"></p>

        <form class="gg-add">
          <label>
            Add savings ($)
            <input type="number"
              min="0.01" max="1000000000"
              step="0.01" placeholder="10" required>
          </label>

          <button class="primary-button" type="submit">
            + Add
          </button>
        </form>

        <div>
          <button type="button" class="gg-secondary gg-remove">
            Delete goal
          </button>
        </div>
      `;

      card.querySelector(".gg-name").textContent = goal.name;

      card.querySelector(".gg-badge").textContent =
        completed ? "✓ Completed" : percent + "% saved";

      card.querySelector(".gg-total").textContent =
        money(goal.saved);

      card.querySelector(".gg-target").textContent =
        "of " + money(goal.target);

      const progress = card.querySelector("progress");
      progress.value = percent;
      progress.setAttribute(
        "aria-label", goal.name + " progress"
      );

      card.querySelector(".gg-deadline").textContent =
        "Target date: " +
        new Date(goal.deadline + "T00:00:00").toLocaleDateString();

      const plan = card.querySelector(".gg-plan");

      if (completed) {
        plan.className = "gg-complete";
        plan.textContent =
          "🐤 You did it! Small steps really do add up.";
      } else if (days <= 0) {
        plan.textContent =
          money(remaining) + " remaining. " +
          (days === 0 ? "Deadline today." : "Target date passed.");
      } else {
        const weekly = Math.min(
          remaining,
          Math.ceil(remaining * 7 / days)
        );

        plan.textContent =
          money(remaining) + " to go • About " +
          money(weekly) + "/week";
      }

      const add = card.querySelector(".gg-add");
      add.hidden = completed;

      add.addEventListener("submit", event => {
        event.preventDefault();

        const amount = cents(add.querySelector("input").value);

        if (!validMoney(amount, 1) || goal.saved + amount > MAX) {
          status.textContent = "Enter a valid savings amount.";
          return;
        }

        const wasCompleted = goal.saved >= goal.target;

        goal.saved += amount;

        const reached =
          !wasCompleted && goal.saved >= goal.target;

        save(reached
          ? "Congratulations! You reached your goal!"
          : money(amount) + " added to your savings."
        );

        render();

        if (reached) celebrate();
      });

      card.querySelector(".gg-remove").addEventListener("click", () => {
        if (!confirm("Delete this savings goal?")) return;

        goals = goals.filter(g => g.id !== goal.id);

        save("Goal deleted.");
        render();
      });

      list.appendChild(card);
    });
  }

  render();

  // DUCKY CONFETTI CELEBRATION

  let activeCanvas = null;
  let animationFrame = 0;

  function celebrate() {

    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    if (animationFrame) cancelAnimationFrame(animationFrame);
    if (activeCanvas) activeCanvas.remove();

    const canvas = document.createElement("canvas");
    activeCanvas = canvas;

    canvas.setAttribute("aria-hidden", "true");

    Object.assign(canvas.style, {
      position: "fixed",
      inset: "0",
      width: "100%",
      height: "100%",
      pointerEvents: "none",
      zIndex: "9999"
    });

    document.body.appendChild(canvas);

    const ctx = canvas.getContext("2d");

    if (!ctx) {
      canvas.remove();
      return;
    }

    const w = window.innerWidth;
    const h = window.innerHeight;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = w * dpr;
    canvas.height = h * dpr;

    ctx.scale(dpr, dpr);

    const colors = [
      "#F58220",
      "#FFD75C",
      "#FFB069",
      "#FFF1C2",
      "#45C49C",
      "#FF8CA7"
    ];

    const particles = Array.from({length: 125}, (_, i) => {

      const left = i % 2 === 0;

      return {
        x: left ? w * 0.12 : w * 0.88,
        y: h * 0.8,
        vx: (left ? 1 : -1) * (1.5 + Math.random() * 8),
        vy: -6 - Math.random() * 11,
        rotation: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.23,
        size: 5 + Math.random() * 7,
        color: colors[i % colors.length],
        duck: i % 6 === 0
      };
    });

    function drawDuck(s) {

      ctx.fillStyle = "#FFCF45";
      ctx.strokeStyle = "#B77212";
      ctx.lineWidth = 0.8;

      // Duck body
      ctx.beginPath();
      ctx.ellipse(-s * 0.2, s * 0.22,
        s * 0.85, s * 0.46, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Duck head
      ctx.beginPath();
      ctx.arc(s * 0.35, -s * 0.3,
        s * 0.48, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Orange beak
      ctx.fillStyle = "#F58220";
      ctx.beginPath();
      ctx.ellipse(s * 0.88, -s * 0.12,
        s * 0.27, s * 0.13, 0, 0, Math.PI * 2);
      ctx.fill();

      // Duck eye
      ctx.fillStyle = "#252019";
      ctx.beginPath();
      ctx.arc(s * 0.48, -s * 0.39,
        s * 0.085, 0, Math.PI * 2);
      ctx.fill();
    }

    const start = performance.now();
    let last = start;

    function animate(now) {

      const elapsed = now - start;

      const dt = Math.min(2, (now - last) / 16.67);
      last = now;

      ctx.clearRect(0, 0, w, h);

      ctx.globalAlpha = Math.min(
        1, Math.max(0, (3200 - elapsed) / 650)
      );

      particles.forEach(p => {

        p.x += p.vx * dt;
        p.y += p.vy * dt;

        p.vy += 0.19 * dt;
        p.vx *= Math.pow(0.994, dt);
        p.rotation += p.spin * dt;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);

        if (p.duck) {
          drawDuck(p.size);
        } else {
          ctx.fillStyle = p.color;
          ctx.fillRect(
            -p.size / 2,
            -p.size / 3,
            p.size,
            p.size * 0.65
          );
        }

        ctx.restore();
      });

      if (elapsed < 3200) {
        animationFrame = requestAnimationFrame(animate);
      } else {
        canvas.remove();
        activeCanvas = null;
        animationFrame = 0;
      }
    }

    animationFrame = requestAnimationFrame(animate);
  }

})();
