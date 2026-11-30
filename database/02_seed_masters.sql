USE village_health;
INSERT INTO districts(name,code) VALUES ('Nandurbar','MH-NDB');
INSERT INTO blocks(district_id,name) VALUES (1,'Nandurbar'),(1,'Shahada'),(1,'Taloda'),(1,'Akkalkuwa'),(1,'Akrani');
INSERT INTO villages(block_id,name,population) VALUES
(1,'Koranit',1800),(1,'Khokarwada',2300),(1,'Dhanora',1600),(1,'Umarde',2100),
(2,'Mandane',1900),(2,'Sultanpur',2200),(2,'Bhamer',1700),(2,'Kalsadi',2400),
(3,'Chinoda',1500),(3,'Morwad',1850),(3,'Taloda Rural',2700),
(4,'Molkheda',2000),(4,'Vadfali',1400),(4,'Akkalkuwa Rural',3100),
(5,'Kathi',1600),(5,'Dhadgaon',2250),(5,'Roshmal',1900),(5,'Khapar',2150);
INSERT INTO vaccines(name,code,recommended_age_days,recommended_age_months,total_doses,gap_days) VALUES
('BCG','BCG',0,0,1,0),('Hepatitis B','HEPB',0,0,3,28),('OPV','OPV',0,0,4,28),('Pentavalent','PENTA',42,0,3,28),('Rotavirus','ROTA',42,0,3,28),('IPV','IPV',42,0,3,56),('MR (Measles-Rubella)','MR',270,0,2,180),('DPT Booster','DPTB',1825,0,2,1825),('Td/TT (pregnancy)','TD',0,0,2,28),('COVID-19','COVID',4380,0,2,84),('Typhoid','TYPH',730,0,1,0);
