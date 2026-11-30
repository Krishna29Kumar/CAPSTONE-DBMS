# Relational algebra and calculus lab

Notation: σ selection, π projection, ⋈ join, ∪ union, − difference, ÷ division, ρ rename. TRC uses tuple variables; DRC uses domain variables. These are formal query descriptions; SQL is executable against the project schema.

| Task | Relational algebra | TRC | DRC | SQL |
|---|---|---|---|---|
| Members in a household | σ household_id=h(M) | {m\|Member(m) ∧ m.household_id=h} | {(i,f,l)\|Member(i,h,f,l,...)} | `SELECT id,first_name,last_name FROM members WHERE household_id=?;` |
| Villages in a block | π id,name(σ block_id=b(V)) | {v\|Village(v) ∧ v.block_id=b} | {(i,n)\|Village(i,b,n,...)} | `SELECT id,name FROM villages WHERE block_id=?;` |
| Given doses for member | π vaccine_id,dose_number(σ member_id=m ∧ status='given'(D)) | {d\|Dose(d) ∧ d.member_id=m ∧ d.status='given'} | {(v,n)\|Dose(m,v,n,...,'given')} | `SELECT vaccine_id,dose_number FROM dose_records WHERE member_id=? AND status='given';` |
| Zero-dose members | M − π member_id(D) | {m\|Member(m) ∧ ¬∃d(Dose(d)∧d.member_id=m.id)} | {(i)\|Member(i,...) ∧ ¬∃v,n Dose(i,v,n,...)} | `SELECT m.id FROM members m WHERE NOT EXISTS(SELECT 1 FROM dose_records d WHERE d.member_id=m.id AND d.status='given');` |
| Doctor villages | π doctor_id,village_id(doctor_villages) | {x\|DoctorVillage(x)} | {(d,v)\|DoctorVillage(d,v)} | `SELECT doctor_id,village_id FROM doctor_villages;` |
| Members with family | M ⋈ H on household_id | {m\|Member(m)∧∃h(Household(h)∧h.id=m.household_id)} | {(m,h)\|Member(m,...)∧Household(h,...)∧h=m.household} | `SELECT m.id,h.household_code FROM members m JOIN households h ON h.id=m.household_id;` |
| Villages with upcoming camp | V ⋈ σ camp_date≥today(C) | {v\|Village(v)∧∃c(Camp(c)∧c.village_id=v.id∧c.camp_date≥today)} | {(i,n)\|Village(i,... )∧∃c Camp(c,i,...)} | `SELECT DISTINCT v.id,v.name FROM villages v JOIN vaccination_camps c ON c.village_id=v.id WHERE c.camp_date>=CURDATE();` |
| Members due a vaccine | M ⋈ DUE − given | {m\|Member(m)∧Due(m)∧¬Given(m)} | {(i)\|Member(i,...)∧Due(i)∧¬Given(i)} | `SELECT member_id FROM vw_overdue_members;` |
| Took every infant vaccine | π member_id,vaccine_id(given infant doses) ÷ π vaccine_id(infant vaccines) | {m\|Member(m)∧∀v(Infant(v)→Took(m,v))} | {(i)\|Member(i,...)∧∀v(Infant(v)→Dose(i,v,...))} | `SELECT d.member_id FROM dose_records d JOIN vaccines v ON v.id=d.vaccine_id WHERE d.status='given' AND v.recommended_age_days<=365 GROUP BY d.member_id HAVING COUNT(DISTINCT d.vaccine_id)=(SELECT COUNT(*) FROM vaccines WHERE recommended_age_days<=365);` |

For a calculus query, each free variable represents one returned tuple/domain value; existential variables describe matching related rows. The division example returns members whose set includes every vaccine in the selected infant schedule.
