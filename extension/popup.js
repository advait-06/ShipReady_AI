document.querySelector("button").onclick = async () => {
  const msg = document.querySelector("p[role]"),
    link = document.querySelector("a");
  link.hidden = true;
  try {
    const [tab] = await chrome.tabs.query({
      active: true,
      currentWindow: true,
    });
    if (!tab?.url?.startsWith("https://")) throw Error();
    const [{ result }] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: measurePage,
    });
    msg.textContent =
      result.width +
      "px wide · " +
      result.checked +
      " visible elements · " +
      Object.keys(result.counts).length +
      " areas to review. Import the saved file in ShipReady.";
    link.href = URL.createObjectURL(
      new Blob([JSON.stringify(result)], { type: "application/json" }),
    );
    link.hidden = false;
  } catch {
    msg.textContent = "Open a regular HTTPS page, then try again.";
  }
};
