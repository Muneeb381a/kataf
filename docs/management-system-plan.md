# Al-Kausar Institute Management System: Mukammal Plan

## 1. Maqsad
Aik hi system mein inquiry se le kar certificate aur internship tak har student ka poora record. Koi hisaab register, Excel aur WhatsApp mein bikhra na rahe.

**Kamyabi ki pehchan**
- Kisi bhi student ki fee, attendance aur progress 10 second mein mil jaye.
- Har raqam ki numbered receipt ho, aur roz ka cash us se milta ho.
- Certificate sirf shartein poori hone par bane aur online verify ho.

## 2. Buniyadi faisla: naya banayein ya purana istemal karein?
`student-manageemnt` project mein pehle se fees, installments, homework, attendance aur bohat kuch hai (Express + Vite). Lekin woh **school** ke liye bana hai (classes, hostel, canteen, transport, multi-school). Maine us ka sirf structure dekha hai, code ka audit nahi kiya.

**Tajweez:** isi website (Next.js + PostgreSQL) ke andar institute ke liye saaf, chhota system banayein, aur purane project se ideas lein.
- Aik codebase, aik database, aik login.
- Online apply form aur certificate verification pehle se yahin hain.
- Institute "course + batch" par chalta hai, "class + section" par nahi.

## 3. Users aur ijazat
| Role | Kya kar sakta hai |
|---|---|
| Owner / Admin | Sab kuch, reports, fee discount aur receipt cancel ki manzoori |
| Office / Accountant | Admission, fee wasooli, receipts, roz ka hisaab |
| Teacher | Apne batches: attendance, syllabus progress, assignments, marks |
| Student | Apni fee, attendance, assignments, results, certificate |
| Public | Online apply, certificate verify |

Walidain ka alag portal baad mein, agar zaroorat ho.

## 4. Modules

### 4.1 Inquiry aur admission
- Website ka apply form, walk-in, phone aur WhatsApp inquiry aik list mein.
- Status: New → Contacted → Visit → Admitted / Not interested, aur follow-up date.
- Aik click se inquiry → admission (data dobara type na ho).
- Admission form ke tamam khane, photo aur documents upload.
- Bhara hua admission form PDF print.

### 4.2 Students
- Profile, roll number, CNIC / B-Form, walid ki maloomat, emergency contact.
- Aik student, kai courses (enrollment).
- Status: Active, Freeze, Completed, Dropped. Record delete nahi hota.
- Student ID card (QR ke sath).

### 4.3 Courses aur syllabus
- Maujooda 9 courses aur un ke modules website ke data se import.
- Har batch ka syllabus progress: kaunsa module, kab shuru, kab khatam.
- Class mein parhaya gaya topic aur lab ka record.
- Notes, files aur video links per module.

### 4.4 Batches aur timetable
- Course, teacher, lab, din, waqt, seats, start aur end date.
- Mard aur khawateen ke alag batches.
- Lab / computer clash aur seat full ki warning.

### 4.5 Attendance
- Teacher mobile se 1 minute mein: Present, Absent, Late, Leave.
- Student ki percentage aur kam attendance ki list.
- Lagataar ghair hazri par follow-up.
- Baad mein: ID card QR scan.
- Staff attendance.

### 4.6 Fees aur accounts (sab se ahem)
- **Har student ki fee alag ho sakti hai:** course ki default fee bhari aaye, admission ke waqt tay shuda fee, discount aur installments badli ja sakein (wajah aur kis ne badli, record ho).
- Fee ke hissay: admission fee, monthly ya installments, certificate fee, discount.
- **Refund policy nahi hai,** is liye refund module nahi banega. Ghalat entry sirf receipt cancel se theek hogi.
- Due list, overdue list, partial payment, advance.
- Receipt maujooda design par (student copy + office copy), number system khud de.
- **Receipt delete nahi hoti:** sirf cancel, wajah aur manzoori ke sath.
- Tareeqe: Cash, bank, Easypaisa, JazzCash, transaction ID ke sath.
- Day closing: aaj kitna aaya, kis ne liya, cash match.
- Kharche (rent, bijli, salaries) aur mahana munafa.
- Teacher / staff salary.

### 4.7 Assignments
- Teacher: title, hidayat, file, due date, total marks, rubric.
- Student: file ya link submit (design file, video link, GitHub link).
- Status: Pending, Submitted, Late, Checked, Resubmit.
- Marks aur feedback; kis ne submit nahi kiya.
- Har course ka final project alag, aur student ka portfolio.
- Bari files (video) ke liye upload ke bajaye Drive / YouTube link.

### 4.8 Tests aur results
- Quiz, practical aur final project marks.
- Passing marks 75% (settings se badle ja sakein).
- Result card PDF.

### 4.9 Certificates aur verification
Certificate tabhi banega jab yeh sab poora ho (hadd settings mein):
- attendance kam az kam **75%**;
- passing marks kam az kam **75%** (zaroori assignments aur final project jama hon);
- fee clear.

Phir:
- Unique ID + QR code, PDF certificate.
- `/verify` page (pehle se mojood) par naam, course, tareekh, status.
- Ghalti ho to revoke ya reissue, history ke sath.
- Admin override sirf wajah likh kar.
- Baad mein agar bahar ke employers ko zaroorat ho: Open Badges 3.0 (digitally signed credential).

### 4.10 Internship
- Eligibility, mentor, tasks, mahana feedback, internship letter.

### 4.11 Messages
- **Phase 1 (muft):** button dabayein, WhatsApp tayyar message ke sath khule, staff send kare.
- **Baad mein:** WhatsApp Business API se khud fee reminder, ghair hazri aur result messages. Yeh paid hai. Third party blogs ke mutabiq Pakistan mein utility message taqreeban $0.015 hai; Meta ki official rate list se confirm karein.
- Announcements student portal mein.

### 4.12 Dashboard aur reports
- Aaj ki wasooli, overdue fee, naye admissions, aaj ki ghair hazri.
- Course wise students aur aamdani, inquiry se admission ka tanasub, dropouts.
- Excel aur PDF export.

### 4.13 Settings
- Institute maloomat, sessions, fee heads, attendance aur pass ki shartein, users, activity log, backup.

## 5. Technical design

**Stack:** maujooda Next.js + PostgreSQL + Drizzle. Login ke liye tayyar, aazmaya hua auth library. Files ke liye private cloud storage. PDF aur QR server par.

**Hissay:** `/admin` (staff), `/teacher`, `/portal` (student), aur maujooda public website.

**Aage doosre institutes ko bechna:** abhi system sirf Al-Kausar ke liye banega. Lekin har table mein shuru se `institute_id` hoga, aur naam, logo, fee, 75% wali shartein settings se aayengi, code mein fix nahi hongi. Alag signup, subscription aur billing baad ka kaam hai.

**Database ke bare tables**
- Log: `users`, `roles`, `students`, `guardians`, `staff`, `documents`
- Taleem: `courses`, `modules`, `batches`, `enrollments`, `class_sessions`, `attendance`
- Kaam: `assignments`, `submissions`, `assessments`, `marks`
- Paisa: `fee_plans`, `invoices`, `payments`, `receipts`, `expenses`, `salaries`
- Baqi: `inquiries` (maujooda `applications`), `certificates` (maujooda), `internships`, `messages`, `audit_log`

**Hifazat (lazmi)**
- Har page aur har action par server side permission check.
- Student sirf apna data dekhe. CNIC aur documents public link par na hon.
- Fee mein har tabdeeli ka log: kis ne, kab, kya.
- Rozana automatic backup, aur mahine mein aik dafa restore test.
- Staff ke strong passwords; admin ke liye 2-step login.

## 6. Marahil
Waqt andaza hai (aik developer, poora waqt). Har marhale ke baad office use shuru kare.

| Phase | Kya banega | Andaza | Tayyar tab jab |
|---|---|---|---|
| 0 | Course ki default fee aur discount ke ikhtiyar tay; screens ka khaka | 1 hafta | Rules likhe aur manzoor |
| 1 | Login, roles, courses, batches, inquiry, admission, students | 2–3 hafte | Naya admission poora system mein |
| 2 | Fee plans, wasooli, receipts, due list, day closing | 2–3 hafte | Aik mahina register ke sath hisaab match |
| 3 | Attendance, syllabus progress, teacher panel | 2 hafte | Teachers rozana mobile se lagayein |
| 4 | Student portal, assignments, marks | 2–3 hafte | Aik batch assignments portal par de |
| 5 | Results, certificate eligibility, QR certificates, internship | 2 hafte | Certificate system se jari ho |
| 6 | Reports, kharche, salaries, WhatsApp API, online payment | 2–4 hafte | Zaroorat ke mutabiq |

Kul: taqreeban 3 se 4 mahine. Sab se pehle faida Phase 1 aur 2 se milega.

**Online payment:** JazzCash / Easypaisa API ke liye merchant account aur un ki approval chahiye, is liye darkhwast pehle de dein. Tab tak transaction ID se manual entry.

## 7. Purana data
Maujooda students aur baqaya fee ki Excel sheet banayein; system mein import hogi. Pehla mahina register aur system dono chalayein.

## 8. Khatre aur hal
| Khatra | Hal |
|---|---|
| Staff istemal na kare | Chhoti screens, 1 din training, marhala war shuru |
| Fee mein gharbar | Receipt cancel par manzoori, activity log, day closing |
| Internet ya bijli band | Chhapi hui receipt book (`npm run receipt -- 1 50`), baad mein entry. System ke numbers se alag series rakhein |
| Data zaya | Automatic backup aur restore test |
| Bohat bara system, kabhi mukammal na ho | Phase 1–2 pehle chalu karein |

## 9. Faisle
**Tay ho chuke**
- Fee har student ke liye alag ho sakti hai.
- Refund policy nahi hai.
- Certificate: 75% attendance aur 75% passing marks.
- Abhi sirf apne institute ke liye; baad mein doosre institutes ko bechna hai.

**Abhi baqi**
1. Har course ki default fee, aur discount kaun de sakta hai?
2. Abhi kitne students, teachers, labs aur computers?
3. Aik branch ya aage aur bhi?
4. System kaun kaun chalayega?
5. Student portal login: mobile number ya roll number?
6. Urdu interface chahiye?

## 10. Research ke zariye
Zyada tar nataij vendors ke marketing pages the, is liye inhein features ki ideas samjhein, saboot nahi. Assignments, certificate shartein aur waqt ke andaze meri tajweez hain.

- [SpaceBasic: institute management system](https://www.spacebasic.com/blogs/institute-management-system)
- [ZenoxERP](https://zenoxerp.com/institute-management-software.html)
- [OpenEduCat: Pakistan](https://openeducat.org/education-software-pakistan/)
- [GLOWSIMS](https://glowsims.com/solutions)
- [Student Care](https://studentcare.pk)
- [1EdTech: Open Badges 3.0 certification guide](https://standards.1edtech.org/open-badges/specifications/standards/v3p0/cert)
- [ProPakistani: WhatsApp business message rates](https://propakistani.pk/2026/09/15/meta-charges-pakistan-11x-more-than-india-for-whatsapp-business-messages/)
- [Paymob: Easypaisa payments](https://paymob.readme.io/docs/easypaisa-payments)
