// Lab exercises, all built around a computer institute: fees, attendance, grades, admission forms.
// checks: JavaScript expressions run on the student's page, in order (a later check may rely on an earlier one).
// answer: a correct solution. Used only to test the exercises; it is never stored or shown to students.
const c = (label, test) => ({ label, test });

const sqlSetup = `CREATE TABLE courses (id serial PRIMARY KEY, name text NOT NULL, fee integer NOT NULL, weeks integer NOT NULL);
CREATE TABLE students (id serial PRIMARY KEY, name text NOT NULL, city text NOT NULL, joined date NOT NULL);
CREATE TABLE enrollments (id serial PRIMARY KEY, student_id integer REFERENCES students(id), course_id integer REFERENCES courses(id), paid integer NOT NULL, status text NOT NULL DEFAULT 'active');
INSERT INTO courses (name, fee, weeks) VALUES ('Graphic Design', 18000, 12), ('Web Development', 24000, 16), ('Digital Marketing', 15000, 8), ('AI Basics', 20000, 10);
INSERT INTO students (name, city, joined) VALUES ('Ali', 'Lahore', '2026-01-10'), ('Sara', 'Karachi', '2026-01-15'), ('Bilal', 'Lahore', '2026-02-01'), ('Hina', 'Multan', '2026-02-12'), ('Usman', 'Lahore', '2026-03-03'), ('Ayesha', 'Karachi', '2026-03-20');
INSERT INTO enrollments (student_id, course_id, paid, status) VALUES (1, 1, 18000, 'active'), (1, 2, 10000, 'active'), (2, 2, 24000, 'active'), (3, 3, 5000, 'active'), (4, 1, 18000, 'dropped'), (5, 4, 20000, 'active');`;
const sqlNote = "Tables: courses (id, name, fee, weeks), students (id, name, city, joined), enrollments (id, student_id, course_id, paid, status).";

export const exercises = [
  // ---------------------------------------------------------------- HTML
  {
    track: "html", level: "easy", title: "Visiting card",
    instructions: "Make a visiting card for yourself: your name in an h1, your job in a p, and an email link (a) that opens the mail app.",
    hint: 'A mail link looks like <a href="mailto:you@example.com">Email me</a>',
    starter: "<!-- your visiting card -->\n",
    answer: '<h1>Muneeb</h1><p>Web developer</p><a href="mailto:me@example.com">Email me</a>',
    checks: [c("Your name is in an h1", `(document.querySelector("h1")?.textContent.trim().length||0)>0`), c("Your job is in a p", `(document.querySelector("p")?.textContent.trim().length||0)>0`), c("The link opens an email (mailto:)", `!!document.querySelector('a[href^="mailto:"]')`)],
  },
  {
    track: "html", level: "easy", title: "Course timetable",
    instructions: "Build a timetable table with a header row (Day, Time, Course) and at least 3 class rows below it. Use thead, tbody, th and td.",
    hint: "Header cells are th inside thead. Each class is a tr inside tbody with three td cells.",
    starter: "<table>\n  \n</table>\n",
    answer: "<table><thead><tr><th>Day</th><th>Time</th><th>Course</th></tr></thead><tbody><tr><td>Mon</td><td>4pm</td><td>Web</td></tr><tr><td>Tue</td><td>5pm</td><td>Design</td></tr><tr><td>Wed</td><td>6pm</td><td>AI</td></tr></tbody></table>",
    checks: [c("The table has a thead", `!!document.querySelector("table thead")`), c("Three header cells (th)", `document.querySelectorAll("thead th").length>=3`), c("At least 3 rows in tbody", `document.querySelectorAll("tbody tr").length>=3`), c("Each row has 3 cells", `[...document.querySelectorAll("tbody tr")].every(r=>r.querySelectorAll("td").length===3)`)],
  },
  {
    track: "html", level: "easy", title: "Photo with a caption",
    instructions: "Show a photo with a caption underneath. Use figure, img (with alt text) and figcaption.",
    hint: "figure wraps both the img and the figcaption. alt describes the picture for people who cannot see it.",
    starter: "<!-- figure goes here -->\n",
    answer: '<figure><img src="photo.jpg" alt="Students in the lab"><figcaption>Our computer lab</figcaption></figure>',
    checks: [c("A figure with an img inside", `!!document.querySelector("figure img")`), c("The img has alt text", `(document.querySelector("img")?.getAttribute("alt")||"").trim().length>0`), c("A figcaption inside the figure", `(document.querySelector("figure figcaption")?.textContent.trim().length||0)>0`)],
  },
  {
    track: "html", level: "medium", title: "Admission form",
    instructions: "Build an admission form with: a name (text), an email, a phone (tel), a course choice (select with at least 3 options), a message (textarea) and a submit button. Every input needs a label connected to it.",
    hint: 'Connect a label with <label for="name">, and give the input id="name". The button needs type="submit".',
    starter: "<form>\n  \n</form>\n",
    answer: '<form><label for="n">Name</label><input id="n" type="text"><label for="e">Email</label><input id="e" type="email"><label for="p">Phone</label><input id="p" type="tel"><label for="c">Course</label><select id="c"><option>Design</option><option>Web</option><option>AI</option></select><label for="m">Message</label><textarea id="m"></textarea><button type="submit">Apply</button></form>',
    checks: [c("A text input for the name", `!!document.querySelector('form input[type="text"]')`), c("An email input", `!!document.querySelector('form input[type="email"]')`), c("A phone (tel) input", `!!document.querySelector('form input[type="tel"]')`), c("A select with at least 3 options", `(document.querySelector("form select")?.options.length||0)>=3`), c("A textarea", `!!document.querySelector("form textarea")`), c("A submit button", `!!document.querySelector('form button[type="submit"], form input[type="submit"]')`), c("Every label is connected to a field", `document.querySelectorAll("label").length>=4&&[...document.querySelectorAll("label")].every(l=>l.control)`)],
  },
  {
    track: "html", level: "medium", title: "A proper page layout",
    instructions: "Lay out a page the way professionals do: header (with a nav inside), main (with a section inside that has an h2), and a footer. Use these exact tags.",
    hint: "These tags describe the meaning of each part of the page, so screen readers and Google understand it.",
    starter: "<!-- header, nav, main, section, h2, footer -->\n",
    answer: "<header><nav><a href='#'>Home</a></nav></header><main><section><h2>Courses</h2></section></main><footer>Al-Kausar</footer>",
    checks: [c("A header containing a nav", `!!document.querySelector("header nav")`), c("A main containing a section", `!!document.querySelector("main section")`), c("The section has an h2", `!!document.querySelector("section h2")`), c("A footer", `!!document.querySelector("footer")`), c("The footer comes last on the page", `[...document.body.children].filter(e=>e.tagName!=="SCRIPT").pop()===document.querySelector("footer")`)],
  },
  {
    track: "html", level: "medium", title: "Steps to join",
    instructions: "Write the steps to join the institute as a numbered list (ol) of at least 3 steps. Inside one step, add a bulleted list (ul) of the documents to bring.",
    hint: "A list can sit inside a li of another list: <li>Bring documents <ul>...</ul></li>",
    starter: "<h2>How to join</h2>\n",
    answer: "<ol><li>Visit us</li><li>Bring documents<ul><li>CNIC</li><li>Photo</li></ul></li><li>Pay the fee</li></ol>",
    checks: [c("A numbered list with 3 or more steps", `document.querySelectorAll("ol > li").length>=3`), c("A bulleted list inside a step", `!!document.querySelector("ol li ul")`), c("The bulleted list has 2 or more items", `(document.querySelector("ol li ul")?.querySelectorAll("li").length||0)>=2`)],
  },

  // ---------------------------------------------------------------- CSS
  {
    track: "css", level: "easy", title: "Go green",
    instructions: "Make the heading green and 36px big. (Write only the CSS: the page is already there.)",
    hint: "Use h1 { color: green; font-size: 36px; }",
    page: "<h1>Al-Kausar Computer Institute</h1>", starter: "h1 {\n  \n}",
    answer: "h1 { color: green; font-size: 36px; }",
    checks: [c("The heading is green", `(()=>{const [r,g,b]=getComputedStyle(document.querySelector("h1")).color.match(/\\d+/g).map(Number);return g>r+40&&g>b+40})()`), c("The font size is 36px", `getComputedStyle(document.querySelector("h1")).fontSize==="36px"`)],
  },
  {
    track: "css", level: "easy", title: "A rounded card",
    instructions: "Style the .card: space inside it (padding at least 16px), rounded corners (border-radius at least 12px), and a background colour.",
    hint: "padding: 20px; border-radius: 16px; background: #eef7ef;",
    page: '<div class="card">Web Development</div>', starter: ".card {\n  \n}",
    answer: ".card { padding: 20px; border-radius: 16px; background: #eef7ef; }",
    checks: [c("Padding is at least 16px", `parseFloat(getComputedStyle(document.querySelector(".card")).paddingTop)>=16`), c("Corners are rounded (12px or more)", `parseFloat(getComputedStyle(document.querySelector(".card")).borderTopLeftRadius)>=12`), c("It has a background colour", `getComputedStyle(document.querySelector(".card")).backgroundColor!=="rgba(0, 0, 0, 0)"`)],
  },
  {
    track: "css", level: "medium", title: "Perfect centre",
    instructions: "Make .screen 300px tall and place .box exactly in its centre, both across and down, using flexbox.",
    hint: "On the parent: display: flex; justify-content: center; align-items: center;",
    page: '<div class="screen"><div class="box">Hi</div></div>', starter: ".screen {\n  \n}",
    answer: ".screen { height: 300px; display: flex; justify-content: center; align-items: center; }",
    checks: [c(".screen is 300px tall", `getComputedStyle(document.querySelector(".screen")).height==="300px"`), c(".screen uses flexbox", `getComputedStyle(document.querySelector(".screen")).display==="flex"`), c("Centred across", `getComputedStyle(document.querySelector(".screen")).justifyContent==="center"`), c("Centred down", `getComputedStyle(document.querySelector(".screen")).alignItems==="center"`)],
  },
  {
    track: "css", level: "medium", title: "Button with a hover",
    instructions: "Style the .btn: a green background, rounded corners (at least 6px) and white text. Then add a .btn:hover rule that changes its colour.",
    hint: ".btn:hover { background: darkgreen; }  A separate rule that applies only when the mouse is over the button.",
    page: '<button class="btn">Enrol now</button>', starter: ".btn {\n  \n}\n",
    answer: ".btn { background: green; color: white; border: 0; border-radius: 8px; padding: 10px 18px; } .btn:hover { background: darkgreen; }",
    checks: [c("Green background", `(()=>{const [r,g,b]=getComputedStyle(document.querySelector(".btn")).backgroundColor.match(/\\d+/g).map(Number);return g>r+30&&g>b+30})()`), c("White text", `getComputedStyle(document.querySelector(".btn")).color==="rgb(255, 255, 255)"`), c("Rounded corners (6px or more)", `parseFloat(getComputedStyle(document.querySelector(".btn")).borderTopLeftRadius)>=6`), c("A .btn:hover rule exists", `[...document.styleSheets].some(s=>[...s.cssRules].some(r=>r.selectorText&&r.selectorText.includes(".btn:hover")))`)],
  },
  {
    track: "css", level: "medium", title: "Three course cards in a row",
    instructions: "Use CSS grid so the .courses boxes sit in 3 equal columns, with a gap of at least 12px between them.",
    hint: "display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px;",
    page: '<div class="courses"><div>Design</div><div>Web</div><div>Marketing</div><div>AI</div><div>Video</div><div>Office</div></div>', starter: ".courses {\n  \n}",
    answer: ".courses { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }",
    checks: [c(".courses is a grid", `getComputedStyle(document.querySelector(".courses")).display==="grid"`), c("Exactly 3 columns", `getComputedStyle(document.querySelector(".courses")).gridTemplateColumns.trim().split(/\\s+/).length===3`), c("Gap of 12px or more", `parseFloat(getComputedStyle(document.querySelector(".courses")).columnGap)>=12`)],
  },
  {
    track: "css", level: "hard", title: "A navigation bar",
    instructions: "Style the .nav: a dark background, links in a row with space between them (flexbox, space-between), white links without underline, and padding of at least 12px.",
    hint: "Style .nav a for the links: color: white; text-decoration: none;",
    page: '<nav class="nav"><a href="#">Home</a><a href="#">Courses</a><a href="#">Contact</a></nav>', starter: ".nav {\n  \n}\n",
    answer: ".nav { background: #14201a; display: flex; justify-content: space-between; padding: 14px; } .nav a { color: white; text-decoration: none; }",
    checks: [c("Dark background", `(()=>{const m=getComputedStyle(document.querySelector(".nav")).backgroundColor.match(/\\d+/g).map(Number);return m[0]+m[1]+m[2]<250&&getComputedStyle(document.querySelector(".nav")).backgroundColor!=="rgba(0, 0, 0, 0)"})()`), c("Flexbox with space between", `getComputedStyle(document.querySelector(".nav")).display==="flex"&&getComputedStyle(document.querySelector(".nav")).justifyContent==="space-between"`), c("Links are white", `[...document.querySelectorAll(".nav a")].every(a=>getComputedStyle(a).color==="rgb(255, 255, 255)")`), c("No underline on links", `[...document.querySelectorAll(".nav a")].every(a=>getComputedStyle(a).textDecorationLine==="none")`), c("Padding of 12px or more", `parseFloat(getComputedStyle(document.querySelector(".nav")).paddingTop)>=12`)],
  },
  {
    track: "css", level: "hard", title: "Works on phones too",
    instructions: "Make .box take the full width by default, but only 50% width on screens at least 600px wide. Use a @media (min-width: 600px) rule.",
    hint: ".box { width: 100%; }  then  @media (min-width: 600px) { .box { width: 50%; } }",
    page: '<div class="box">Resize me</div>', starter: ".box {\n  \n}\n",
    answer: ".box { width: 100%; } @media (min-width: 600px) { .box { width: 50%; } }",
    checks: [c(".box has a width set", `[...document.styleSheets].some(s=>[...s.cssRules].some(r=>r.selectorText===".box"&&r.style.width==="100%"))`), c("A @media rule with min-width: 600px", `[...document.styleSheets].some(s=>[...s.cssRules].some(r=>r instanceof CSSMediaRule&&/min-width:\\s*600px/.test(r.conditionText)))`), c("Inside it, .box becomes 50% wide", `[...document.styleSheets].some(s=>[...s.cssRules].some(r=>r instanceof CSSMediaRule&&[...r.cssRules].some(x=>x.selectorText===".box"&&x.style.width==="50%")))`)],
  },

  // ---------------------------------------------------------------- JavaScript
  {
    track: "js", level: "easy", title: "Fee after discount",
    instructions: "Write discountedFee(fee, percent) that returns the fee after taking the discount off. Example: discountedFee(18000, 10) is 16200.",
    hint: "Take off fee * percent / 100.",
    starter: "function discountedFee(fee, percent) {\n  \n}",
    answer: "function discountedFee(fee, percent) { return fee - (fee * percent) / 100; }",
    checks: [c("discountedFee(18000, 10) is 16200", "discountedFee(18000,10)===16200"), c("discountedFee(20000, 0) is 20000", "discountedFee(20000,0)===20000"), c("discountedFee(15000, 50) is 7500", "discountedFee(15000,50)===7500")],
  },
  {
    track: "js", level: "easy", title: "Attendance percentage",
    instructions: "Write attendance(present, total) that returns the attendance as a whole-number percentage (rounded). If total is 0, return 0. Example: attendance(18, 24) is 75.",
    hint: "Math.round(present / total * 100). Check total first so you never divide by zero.",
    starter: "function attendance(present, total) {\n  \n}",
    answer: "function attendance(p, t) { return t === 0 ? 0 : Math.round((p / t) * 100); }",
    checks: [c("attendance(18, 24) is 75", "attendance(18,24)===75"), c("attendance(1, 3) is 33", "attendance(1,3)===33"), c("attendance(0, 0) is 0", "attendance(0,0)===0")],
  },
  {
    track: "js", level: "medium", title: "Marks to grade",
    instructions: "Write grade(marks): 90 or more is 'A+', 80 or more 'A', 70 or more 'B', 60 or more 'C', anything lower 'F'.",
    hint: "Use if / else if from the highest mark downwards, and return as soon as one matches.",
    starter: "function grade(marks) {\n  \n}",
    answer: "function grade(m) { if (m >= 90) return 'A+'; if (m >= 80) return 'A'; if (m >= 70) return 'B'; if (m >= 60) return 'C'; return 'F'; }",
    checks: [c("grade(95) is A+", "grade(95)==='A+'"), c("grade(80) is A", "grade(80)==='A'"), c("grade(79) is B", "grade(79)==='B'"), c("grade(60) is C", "grade(60)==='C'"), c("grade(59) is F", "grade(59)==='F'")],
  },
  {
    track: "js", level: "medium", title: "How many passed",
    instructions: "Write countPassed(marks) that takes an array of marks and returns how many are 75 or more (the passing mark). Example: countPassed([80, 74, 75, 90, 10]) is 3.",
    hint: "marks.filter(m => m >= 75).length",
    starter: "function countPassed(marks) {\n  \n}",
    answer: "function countPassed(marks) { return marks.filter((m) => m >= 75).length; }",
    checks: [c("countPassed([80, 74, 75, 90, 10]) is 3", "countPassed([80,74,75,90,10])===3"), c("countPassed([]) is 0", "countPassed([])===0")],
  },
  {
    track: "js", level: "medium", title: "Name initials",
    instructions: 'Write initials(name) that returns the capital first letters of every word. Example: initials("muhammad muneeb") is "MM".',
    hint: "name.split(' ') gives the words. Take charAt(0).toUpperCase() of each and join them.",
    starter: "function initials(name) {\n  \n}",
    answer: "function initials(name) { return name.split(' ').filter(Boolean).map((w) => w.charAt(0).toUpperCase()).join(''); }",
    checks: [c('initials("muhammad muneeb") is "MM"', 'initials("muhammad muneeb")==="MM"'), c('initials("ali raza khan") is "ARK"', 'initials("ali raza khan")==="ARK"'), c('initials("Sara") is "S"', 'initials("Sara")==="S"')],
  },
  {
    track: "js", level: "medium", title: "Roll number maker",
    instructions: 'Write rollNo(n) that returns a roll number like "AK-0007": AK, a dash, then the number padded with zeros to 4 digits. rollNo(125) is "AK-0125".',
    hint: "String(n).padStart(4, '0') pads the number with zeros on the left.",
    starter: "function rollNo(n) {\n  \n}",
    answer: "function rollNo(n) { return 'AK-' + String(n).padStart(4, '0'); }",
    checks: [c('rollNo(7) is "AK-0007"', 'rollNo(7)==="AK-0007"'), c('rollNo(125) is "AK-0125"', 'rollNo(125)==="AK-0125"'), c('rollNo(1000) is "AK-1000"', 'rollNo(1000)==="AK-1000"')],
  },
  {
    track: "js", level: "medium", title: "Cricket run rate",
    instructions: "Write runRate(runs, overs) that returns runs per over rounded to 2 decimal places. runRate(95, 12) is 7.92.",
    hint: "Math.round(value * 100) / 100 rounds to 2 decimals.",
    starter: "function runRate(runs, overs) {\n  \n}",
    answer: "function runRate(r, o) { return Math.round((r / o) * 100) / 100; }",
    checks: [c("runRate(180, 20) is 9", "runRate(180,20)===9"), c("runRate(95, 12) is 7.92", "runRate(95,12)===7.92"), c("runRate(50, 8) is 6.25", "runRate(50,8)===6.25")],
  },
  {
    track: "js", level: "hard", title: "Top scorer",
    instructions: "Write topScorer(students) for an array like [{ name: 'Ali', marks: 82 }, ...]. Return the name of the student with the highest marks, or null if the array is empty.",
    hint: "Keep a variable for the best student so far and compare each student's marks to it.",
    starter: "function topScorer(students) {\n  \n}",
    answer: "function topScorer(s) { if (!s.length) return null; return s.reduce((a, b) => (b.marks > a.marks ? b : a)).name; }",
    checks: [c("Finds the highest marks", `topScorer([{name:"Ali",marks:82},{name:"Sara",marks:91},{name:"Bilal",marks:67}])==="Sara"`), c("Works with one student", `topScorer([{name:"Hina",marks:50}])==="Hina"`), c("An empty list gives null", "topScorer([])===null")],
  },
  {
    track: "js", level: "hard", title: "Student list",
    instructions: "Make the Add button work: it adds the typed name as a new li in the list, then clears the box. If the box is empty, do nothing.",
    hint: "button.addEventListener('click', ...) then document.createElement('li'), list.appendChild(li), input.value = ''.",
    page: '<input id="name" placeholder="Student name"> <button id="add">Add</button><ul id="list"></ul>',
    starter: 'const input = document.getElementById("name");\nconst button = document.getElementById("add");\nconst list = document.getElementById("list");\n\n',
    answer: 'document.getElementById("add").addEventListener("click",()=>{const i=document.getElementById("name");const v=i.value.trim();if(!v)return;const li=document.createElement("li");li.textContent=v;document.getElementById("list").appendChild(li);i.value="";});',
    checks: [c("Two names make two list items, in order", `(()=>{const i=document.getElementById("name"),b=document.getElementById("add"),l=document.getElementById("list");i.value="Ali";b.click();i.value="Sara";b.click();return l.children.length===2&&l.children[0].textContent.trim()==="Ali"&&l.children[1].textContent.trim()==="Sara"})()`), c("An empty box adds nothing", `(()=>{const i=document.getElementById("name"),b=document.getElementById("add"),l=document.getElementById("list"),n=l.children.length;i.value="";b.click();return l.children.length===n})()`), c("The box is cleared after adding", `(()=>{const i=document.getElementById("name"),b=document.getElementById("add");i.value="Zed";b.click();return i.value===""})()`)],
  },
  {
    track: "js", level: "hard", title: "Dark mode switch",
    instructions: "Make the button switch dark mode: each click adds the class dark to the body, and the next click removes it again.",
    hint: "document.body.classList.toggle('dark') adds the class if missing and removes it if present.",
    page: '<button id="mode">Dark mode</button><p>Hello students</p>',
    starter: 'const button = document.getElementById("mode");\n\n',
    answer: 'document.getElementById("mode").addEventListener("click",()=>document.body.classList.toggle("dark"));',
    checks: [c("First click turns dark mode on", `(document.getElementById("mode").click(), document.body.classList.contains("dark"))`), c("Second click turns it off", `(document.getElementById("mode").click(), !document.body.classList.contains("dark"))`)],
  },

  // ---------------------------------------------------------------- PostgreSQL
  {
    track: "sql", level: "easy", title: "Cheapest course first",
    instructions: `Show the name and fee of every course, cheapest first. ${sqlNote}`,
    hint: "SELECT name, fee FROM courses ORDER BY fee;",
    setupSql: sqlSetup, solutionSql: "SELECT name, fee FROM courses ORDER BY fee ASC;", starter: "-- write your query below\n",
    answer: "SELECT name, fee FROM courses ORDER BY fee",
  },
  {
    track: "sql", level: "easy", title: "The Lahore batch",
    instructions: `Show the names of students who live in Lahore, in A to Z order. ${sqlNote}`,
    hint: "WHERE city = 'Lahore' filters the rows, ORDER BY name sorts them.",
    setupSql: sqlSetup, solutionSql: "SELECT name FROM students WHERE city = 'Lahore' ORDER BY name;", starter: "SELECT ",
    answer: "SELECT name FROM students WHERE city='Lahore' ORDER BY name",
  },
  {
    track: "sql", level: "easy", title: "Count the students",
    instructions: `How many students are there in total? Return one number. ${sqlNote}`,
    hint: "count(*) counts rows.",
    setupSql: sqlSetup, solutionSql: "SELECT count(*) FROM students;", starter: "SELECT ",
    answer: "SELECT count(*) FROM students",
  },
  {
    track: "sql", level: "medium", title: "Students in each city",
    instructions: `For every city, show the city and how many students live there, in A to Z order of city. ${sqlNote}`,
    hint: "GROUP BY city, and count(*) for each group.",
    setupSql: sqlSetup, solutionSql: "SELECT city, count(*) AS students FROM students GROUP BY city ORDER BY city;", starter: "SELECT ",
    answer: "SELECT city, count(*) FROM students GROUP BY city ORDER BY city",
  },
  {
    track: "sql", level: "medium", title: "Fee collected so far",
    instructions: `What is the total of money paid (the paid column) in enrolments that are still active? Return one number. ${sqlNote}`,
    hint: "sum(paid) with WHERE status = 'active'.",
    setupSql: sqlSetup, solutionSql: "SELECT sum(paid) FROM enrollments WHERE status = 'active';", starter: "SELECT ",
    answer: "SELECT sum(paid) FROM enrollments WHERE status='active'",
  },
  {
    track: "sql", level: "medium", title: "Who studies what",
    instructions: `List each active enrolment as: student name, course name. Order by student name, then course name. ${sqlNote}`,
    hint: "JOIN enrollments to students and to courses: JOIN students s ON s.id = e.student_id",
    setupSql: sqlSetup, solutionSql: "SELECT s.name, c.name FROM enrollments e JOIN students s ON s.id = e.student_id JOIN courses c ON c.id = e.course_id WHERE e.status = 'active' ORDER BY s.name, c.name;", starter: "SELECT ",
    answer: "SELECT s.name, c.name FROM enrollments e JOIN students s ON s.id=e.student_id JOIN courses c ON c.id=e.course_id WHERE e.status='active' ORDER BY s.name, c.name",
  },
  {
    track: "sql", level: "medium", title: "Open a new course",
    instructions: `Add a new course: Video Editing, fee 16000, 8 weeks. The id is created for you. ${sqlNote}`,
    hint: "INSERT INTO courses (name, fee, weeks) VALUES (...)",
    setupSql: sqlSetup, solutionSql: "INSERT INTO courses (name, fee, weeks) VALUES ('Video Editing', 16000, 8);", verifySql: "SELECT name, fee, weeks FROM courses ORDER BY id", starter: "INSERT INTO courses ",
    answer: "INSERT INTO courses (name, fee, weeks) VALUES ('Video Editing', 16000, 8)",
  },
  {
    track: "sql", level: "medium", title: "Raise every fee by 10%",
    instructions: `The institute raises every course fee by 10 percent. Update the courses table. ${sqlNote}`,
    hint: "UPDATE courses SET fee = fee * 110 / 100;  (no WHERE means every row)",
    setupSql: sqlSetup, solutionSql: "UPDATE courses SET fee = fee * 110 / 100;", verifySql: "SELECT name, fee FROM courses ORDER BY id", starter: "UPDATE courses ",
    answer: "UPDATE courses SET fee = fee * 110 / 100",
  },
  {
    track: "sql", level: "hard", title: "Balance still to pay",
    instructions: `For active enrolments where the student still owes money, show the student name, the course name, and the balance (course fee minus paid) as balance. Biggest balance first, then by student name. ${sqlNote}`,
    hint: "c.fee - e.paid AS balance, and WHERE c.fee - e.paid > 0 AND e.status = 'active'",
    setupSql: sqlSetup, solutionSql: "SELECT s.name, c.name AS course, c.fee - e.paid AS balance FROM enrollments e JOIN students s ON s.id = e.student_id JOIN courses c ON c.id = e.course_id WHERE e.status = 'active' AND c.fee - e.paid > 0 ORDER BY balance DESC, s.name;", starter: "SELECT ",
    answer: "SELECT s.name, c.name, c.fee - e.paid AS balance FROM enrollments e JOIN students s ON s.id=e.student_id JOIN courses c ON c.id=e.course_id WHERE e.status='active' AND c.fee-e.paid>0 ORDER BY balance DESC, s.name",
  },
  {
    track: "sql", level: "hard", title: "Not enrolled yet",
    instructions: `Find the students who have never enrolled in anything (no row in enrollments). Show their names. ${sqlNote}`,
    hint: "LEFT JOIN enrollments, then keep rows where the enrollment id IS NULL.",
    setupSql: sqlSetup, solutionSql: "SELECT s.name FROM students s LEFT JOIN enrollments e ON e.student_id = s.id WHERE e.id IS NULL;", starter: "SELECT ",
    answer: "SELECT s.name FROM students s LEFT JOIN enrollments e ON e.student_id=s.id WHERE e.id IS NULL",
  },
  {
    track: "sql", level: "hard", title: "Clean up dropped enrolments",
    instructions: `Delete every enrolment whose status is dropped. Keep all the others. ${sqlNote}`,
    hint: "DELETE FROM enrollments WHERE ...  Be careful: without WHERE it deletes everything!",
    setupSql: sqlSetup, solutionSql: "DELETE FROM enrollments WHERE status = 'dropped';", verifySql: "SELECT id FROM enrollments ORDER BY id", starter: "DELETE FROM ",
    answer: "DELETE FROM enrollments WHERE status = 'dropped'",
  },
  {
    track: "sql", level: "hard", title: "Build the teachers table",
    instructions: "Create a table named teachers with: id (auto-numbered whole number, primary key), name (text, required), phone (text, may be empty), salary (whole number, may be empty).",
    hint: "id serial PRIMARY KEY, name text NOT NULL, phone text, salary integer",
    setupSql: "", solutionSql: "CREATE TABLE teachers (id serial PRIMARY KEY, name text NOT NULL, phone text, salary integer);", verifySql: "SELECT column_name, data_type, is_nullable FROM information_schema.columns WHERE table_name = 'teachers' ORDER BY ordinal_position", starter: "CREATE TABLE teachers (\n  \n);",
    answer: "CREATE TABLE teachers (id serial PRIMARY KEY, name text NOT NULL, phone text, salary integer)",
  },
];

/** Titles of the first set of exercises. The seed hides them now that the better set above replaces them. */
export const retired = [
  "Your first heading", "A list of courses", "A link to the website", "Colour the heading", "Centre the text", "Three boxes in a row",
  "Add two numbers", "Even or odd", "Sum of a list", "Change the page", "Select everything", "Students from Lahore",
  "How many students", "Highest fee first", "Add a student",
];
