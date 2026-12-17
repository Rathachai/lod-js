/* Shared UI touches for the intermediate lesson pages (same as the beginner track):
   a "Hide explanation" button on the lesson card, reset on lesson change. */
(function () {
  var head = document.querySelector(".lesson .st-head"), body = document.getElementById("lsBody");
  if (!head || !body) return;
  var b = document.createElement("button"); b.className = "btn ghost st-fold"; b.type = "button"; b.setAttribute("aria-expanded", "true"); b.title = "Show or hide the explanation"; b.textContent = "Hide explanation";
  head.appendChild(b);
  function fold(hide) { body.hidden = hide; b.setAttribute("aria-expanded", String(!hide)); b.textContent = hide ? "Show explanation" : "Hide explanation"; }
  b.onclick = function () { fold(!body.hidden); };
  var nav = document.getElementById("lessonNav");
  if (nav) nav.addEventListener("click", function (e) { if (e.target.closest("button")) fold(false); });
})();
