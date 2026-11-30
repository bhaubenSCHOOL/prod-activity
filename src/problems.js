// hardcoded problem set formatted in katex

const tex = String.raw;

const PROBLEMS = [
  {
    source: "F23 #1",
    question: tex`For what value of $t$ is $\langle 2, t, -1\rangle$ perpendicular to $\langle t, 1, 1\rangle$?`,
    choices: [tex`$\frac{1}{5}$`, tex`$\frac{1}{4}$`, tex`$\frac{1}{3}$`, tex`$\frac{2}{3}$`, tex`$1$`],
    answer: "C"
  },
  {
    source: "F23 #9",
    question: tex`Evaluate $\displaystyle\int_1^e x\ln x \, dx$.`,
    choices: [tex`$\frac{e^2-1}{2}$`, tex`$\frac{e^2+1}{2}$`, tex`$\frac{e^2-1}{4}$`, tex`$\frac{e^2+1}{4}$`, tex`$\frac{e^2}{4}$`],
    answer: "D"
  },
  {
    source: "F23 #10",
    question: tex`Evaluate $\displaystyle\int_0^{\pi/2} \sqrt{\sin x}\,\cos^3 x \, dx$.`,
    choices: [tex`$\frac{2}{15}$`, tex`$\frac{4}{15}$`, tex`$\frac{4}{21}$`, tex`$\frac{8}{21}$`, tex`$\frac{3}{10}$`],
    answer: "D"
  },
  {
    source: "F23 #16",
    question: tex`Determine whether the series converges or diverges. If it converges, find its sum: $-5 + 2 - \frac{4}{5} + \frac{8}{25} - \frac{16}{125} + \cdots$`,
    choices: [tex`Converges to $-\frac{2}{5}$`, tex`Converges to $0$`, tex`Converges to $-\frac{25}{7}$`, tex`Converges to $\frac{5}{3}$`, tex`Diverges`],
    answer: "C"
  },
  {
    source: "F24 #6",
    question: tex`Evaluate $\displaystyle\sum_{n=2}^{\infty} \frac{2}{n^2-1}$.`,
    choices: [tex`$\ln 3$`, tex`$\frac{3}{2}$`, tex`$1$`, tex`$2$`, tex`The series is divergent`],
    answer: "B"
  },
  {
    source: "F24 #10",
    question: tex`A triangle has vertices $A=(1,2,3)$, $B=(0,2,4)$, and $C=(2,4,1)$. What is the angle at vertex $A$?`,
    choices: [tex`$\frac{\pi}{6}$`, tex`$\frac{3\pi}{4}$`, tex`$\frac{2\pi}{3}$`, tex`$\frac{\pi}{4}$`, tex`$\frac{\pi}{3}$`],
    answer: "B"
  },
  {
    source: "F24 #22",
    question: tex`Evaluate $\displaystyle\int_1^{\infty} \frac{x-1}{x^4}\,dx$.`,
    choices: [tex`The integral is divergent`, tex`$\frac{5}{6}$`, tex`$\frac{1}{6}$`, tex`$\frac{1}{2}$`, tex`$\frac{1}{3}$`],
    answer: "C"
  },
  {
    source: "F24 #25",
    question: tex`Find the area of the region enclosed by the polar curve $r = 2+\cos\theta$, $0 \le \theta \le 2\pi$.`,
    choices: [tex`$\frac{9\pi}{2}$`, tex`$\frac{17\pi}{2}$`, tex`$8\pi$`, tex`$4\pi$`, tex`$9\pi$`],
    answer: "A"
  },
  {
    source: "F25 #4",
    question: tex`Evaluate $\displaystyle\sum_{n=0}^{\infty} \frac{n+1}{3^n}$.`,
    choices: [tex`$\frac{9}{4}$`, tex`$\frac{3}{2}$`, tex`$\ln\frac{3}{2}$`, tex`$2$`, tex`The series is divergent`],
    answer: "A"
  },
  {
    source: "F25 #19",
    question: tex`What is the radius of convergence $R$ of the power series $\displaystyle\sum_{k=1}^{\infty} \frac{k!\,x^{k+4}}{(3k)^k}$?`,
    choices: [tex`$R=3e$`, tex`$R=\frac{1}{3e}$`, tex`$R=\frac{1}{3}$`, tex`$R=3$`, tex`$R=\frac{3}{e}$`],
    answer: "A"
  },
  {
    source: "F25 #20",
    question: tex`Find the arc length of the polar curve $r=e^{\theta}$, $0\le\theta\le 1$.`,
    choices: [tex`$e-1$`, tex`$\sqrt{2}(e-1)$`, tex`$\sqrt{2}\,e$`, tex`$2(e-1)$`, tex`$e^2-1$`],
    answer: "B"
  },
  {
    source: "F25 #22",
    question: tex`A function is defined by the power series $f(x)=\displaystyle\sum_{k=0}^{\infty}\frac{x^{2k}}{k^3-4}$. What is the fourth derivative $f^{(4)}(0)$?`,
    choices: [tex`$\frac{1}{60}$`, tex`$0$`, tex`$\frac{1}{4}$`, tex`$\frac{2}{5}$`, tex`$6$`],
    answer: "E"
  }
];