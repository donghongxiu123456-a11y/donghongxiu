(function () {
  const button = document.querySelector("#wishButton");
  const toast = document.querySelector("#toast");
  const colors = ["#d95b76", "#e7aa45", "#698768", "#f3a7b7", "#fff1b8"];
  const messages = [
    "生日快乐，露露！新的一岁一定要开心。",
    "愿今天的快乐，能一直续到明年生日。",
    "祝露露漂亮、自由、被爱包围。",
  ];
  let messageIndex = 0;

  button.addEventListener("click", () => {
    showToast(messages[messageIndex]);
    messageIndex = (messageIndex + 1) % messages.length;
    launchConfetti();
  });

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("is-visible");
    window.clearTimeout(showToast.timer);
    showToast.timer = window.setTimeout(() => {
      toast.classList.remove("is-visible");
    }, 2400);
  }

  function launchConfetti() {
    const count = window.matchMedia("(max-width: 760px)").matches ? 28 : 48;

    for (let index = 0; index < count; index += 1) {
      const piece = document.createElement("span");
      const left = Math.random() * 100;
      const delay = Math.random() * 0.26;
      const drift = (Math.random() * 180 - 90).toFixed(0);

      piece.className = "confetti";
      piece.style.left = `${left}vw`;
      piece.style.background = colors[index % colors.length];
      piece.style.animationDelay = `${delay}s`;
      piece.style.setProperty("--drift", `${drift}px`);
      document.body.appendChild(piece);

      window.setTimeout(() => {
        piece.remove();
      }, 3100);
    }
  }
})();
