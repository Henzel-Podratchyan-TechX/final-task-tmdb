let circularProgress = document.querySelector(".circular-progress"),
    progressValue = document.querySelector(".progress-value");
let progressStartValue = 50;

progressStartValue++;
progressValue.textContent = `50%`
circularProgress.style.background = `conic-gradient(#9ACD32 ${progressStartValue * 3.6}deg, #808080 0deg)`
