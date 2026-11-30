USE village_health;
SELECT * FROM vw_village_coverage ORDER BY coverage_pct;
SELECT * FROM vw_overdue_members ORDER BY due_date LIMIT 50;
SELECT h.household_code,v.name village,COUNT(m.id) members FROM households h JOIN villages v ON v.id=h.village_id LEFT JOIN members m ON m.household_id=h.id WHERE NOT EXISTS(SELECT 1 FROM members m2 JOIN dose_records dr ON dr.member_id=m2.id WHERE m2.household_id=h.id) GROUP BY h.id;
SELECT va.name vaccine,COUNT(DISTINCT dr.member_id) vaccinated_members,COUNT(*) doses FROM vaccines va LEFT JOIN dose_records dr ON dr.vaccine_id=va.id AND dr.status='given' GROUP BY va.id;
