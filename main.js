require("dotenv").config();
const { Telegraf, Markup } = require("telegraf");
const sqlite3 = require("sqlite3").verbose();
const express = require("express");

const BOT_TOKEN = process.env.BOT_TOKEN;
const WEBHOOK_HOST = process.env.WEBHOOK_HOST;
const PORT = 8000;
const ADMIN_ID = 7858117466;
const CHANNEL_USERNAME = "@Xorazm_ish_bozor1";

if (!BOT_TOKEN || !WEBHOOK_HOST) {
  throw new Error("BOT_TOKEN or WEBHOOK_HOST is not defined in environment variables.");
}

const bot = new Telegraf(BOT_TOKEN);
const app = express();

// ================= DATABASE =================
const db = new sqlite3.Database("./database.db");

db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      user_id INTEGER PRIMARY KEY,
      hdp INTEGER DEFAULT 0,
      omon INTEGER DEFAULT 0
    )
  `);
});

async function checkSubscription(ctx) {
  try {
    const member = await ctx.telegram.getChatMember(
      CHANNEL_USERNAME,
      ctx.from.id
    );

    return (
      member.status === "member" ||
      member.status === "creator" ||
      member.status === "administrator"
    );
  } catch (err) {
    console.error("Subscription check error:", err.message);
    return false;
  }
}

function subscriptionKeyboard() {
  return Markup.inlineKeyboard([
    [
      Markup.button.url(
        "Obuna bo'lish",
        "https://t.me/Xorazm_ish_bozor1"
      ),
    ],
    [Markup.button.callback("Tekshirish", "check_sub")],
  ]);
}

function mainMenuKeyboard() {
  return Markup.keyboard(["HDP LC", "Omon School"])
    .resize()
    .oneTime(false);
}

bot.start(async (ctx) => {
  const userId = ctx.from.id;

  db.run(
    `INSERT OR IGNORE INTO users (user_id) VALUES (?)`,
    [userId]
  );

  const subscribed = await checkSubscription(ctx);

  if (!subscribed) {
    return ctx.reply(
      "Botdan foydalanish uchun kanalga obuna bo‘ling:",
      subscriptionKeyboard()
    );
  }

  return ctx.reply(
    "Ish joyini tanlang:",
    mainMenuKeyboard()
  );
});

bot.action("check_sub", async (ctx) => {
  const subscribed = await checkSubscription(ctx);

  if (!subscribed) {
    return ctx.answerCbQuery("Siz hali obuna bo‘lmagansiz!", {
      show_alert: true,
    });
  }

  await ctx.deleteMessage().catch(() => {});
  return ctx.reply("Ish joyini tanlang:", mainMenuKeyboard());
});

bot.hears("HDP LC", async (ctx) => {
  const subscribed = await checkSubscription(ctx);
  if (!subscribed) {
    return ctx.reply(
      "Avval kanalga obuna bo‘ling:",
      subscriptionKeyboard()
    );
  }

  db.run(
    `UPDATE users SET hdp = hdp + 1 WHERE user_id = ?`,
    [ctx.from.id]
  );

  return ctx.reply(
    "HDP LC uchun forma:",
    Markup.inlineKeyboard([
      [
        Markup.button.url(
          "Formani ochish",
          "https://forms.gle/f6ZiQtiqCAH1CLy87"
        ),
      ],
    ])
  );
});

bot.hears("Omon School", async (ctx) => {
  const subscribed = await checkSubscription(ctx);
  if (!subscribed) {
    return ctx.reply(
      "Avval kanalga obuna bo‘ling:",
      subscriptionKeyboard()
    );
  }

  db.run(
    `UPDATE users SET omon = omon + 1 WHERE user_id = ?`,
    [ctx.from.id]
  );

  return ctx.reply(
    "Omon School uchun forma:",
    Markup.inlineKeyboard([
      [
        Markup.button.url(
          "Formani ochish",
          "https://forms.gle/97m9hCsBFovYKKrX7"
        ),
      ],
    ])
  );
});

bot.command("admin", async (ctx) => {
  if (ctx.from.id !== ADMIN_ID) return;

  db.get(`SELECT COUNT(*) as total FROM users`, (err, usersRow) => {
    if (err) return console.error(err.message);

    db.get(
      `SELECT SUM(hdp) as total_hdp, SUM(omon) as total_omon FROM users`,
      (err2, clicksRow) => {
        if (err2) return console.error(err2.message);

        ctx.reply(
          `📊 Statistika:\n\n👥 Foydalanuvchilar: ${usersRow.total || 0}\n\n🔹 HDP LC bosilgan: ${clicksRow.total_hdp || 0}\n🔹 Omon School bosilgan: ${clicksRow.total_omon || 0}`
        );
      }
    );
  });
});

app.use(bot.webhookCallback("/webhook"));
bot.telegram.setWebhook(`${WEBHOOK_HOST}/webhook`);

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
});
