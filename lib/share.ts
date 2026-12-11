/**
 * The invite message people share. Countdown wording is the owner's template (v0.15.0);
 * the celebration and memories versions keep the same voice for later phases.
 */
export type SharePhase = "countdown" | "celebration" | "memories";

export function inviteMessage(name: string, url: string, phase: SharePhase = "countdown"): string {
  const n = name.trim() || "our birthday star";
  if (phase === "celebration") {
    return [
      "Hello, I trust you are keeping well! 🎉",
      "",
      `Today we’re celebrating ${n}’s birthday 🎊🎁🎉, and we’d love for you to be part of it!`,
      "",
      "Please add your birthday wishes using the link below. 🔗",
      "",
      "🎉🎁🎉🎁🎉🎁🎉",
      "",
      url,
    ].join("\n");
  }
  if (phase === "memories") {
    return [
      "Hello, I trust you are keeping well! 🎉",
      "",
      `Here are the memories from ${n}’s birthday 🎊🎁🎉: all the wishes, photos and videos in one place.`,
      "",
      "Have a look using the link below. 🔗",
      "",
      "🎉🎁🎉🎁🎉🎁🎉",
      "",
      url,
    ].join("\n");
  }
  return [
    "Hello, I trust you are keeping well! 🎉",
    "",
    `We’ll soon be celebrating ${n}’s birthday 🎊🎁🎉, and we’d love for you to be part of it!`,
    "",
    "Please add your birthday wishes using the link below. 🔗",
    "",
    `Shhh… ${n} hasn’t seen this yet, it will be revealed as a surprise! 🤫🥳`,
    "",
    "🎉🎁🎉🎁🎉🎁🎉",
    "",
    url,
  ].join("\n");
}

export const whatsappLink = (text: string) => `https://wa.me/?text=${encodeURIComponent(text)}`;
export const facebookLink = (url: string) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
