/**
 * The invite message people share. Short enough for a WhatsApp status
 * (under 10 lines and under 700 characters, even with a long name and link).
 */
export type SharePhase = "countdown" | "celebration" | "memories";

export const STATUS_MAX_CHARS = 700;
export const STATUS_MAX_LINES = 9;

export function inviteMessage(name: string, url: string, phase: SharePhase = "countdown"): string {
  const n = name.trim() || "our birthday star";
  if (phase === "celebration") {
    return [
      "Hello, I trust you are keeping well! 🎉",
      `Today we’re celebrating ${n}’s birthday 🎊🎁 and we’d love you to be part of it!`,
      "Please add your birthday wish here 🔗",
      "",
      url,
    ].join("\n");
  }
  if (phase === "memories") {
    return [
      "Hello, I trust you are keeping well! 🎉",
      `Here are the memories from ${n}’s birthday 🎊🎁: the wishes, photos and videos.`,
      "Have a look here 🔗",
      "",
      url,
    ].join("\n");
  }
  return [
    "Hello, I trust you are keeping well! 🎉",
    `We’ll soon be celebrating ${n}’s birthday 🎊🎁 and we’d love you to be part of it!`,
    "Please add your birthday wish here 🔗",
    `Shhh… ${n} hasn’t seen this yet, it’s a surprise! 🤫🥳`,
    "",
    url,
  ].join("\n");
}

/** Characters as people count them (emoji = 1) and lines, for the WhatsApp status limit. */
export function statusFit(text: string) {
  const chars = [...text].length;
  const lines = text.split("\n").length;
  return { chars, lines, ok: chars <= STATUS_MAX_CHARS && lines <= STATUS_MAX_LINES };
}

export const whatsappLink = (text: string) => `https://wa.me/?text=${encodeURIComponent(text)}`;
export const facebookLink = (url: string) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
