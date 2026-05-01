-- Auvergne-Rhône-Alpes
INSERT INTO DEPARTMENT (dept_code, name, id_region) VALUES
('01', 'Ain', (SELECT id_region FROM REGION WHERE name = 'Auvergne-Rhône-Alpes')),
('03', 'Allier', (SELECT id_region FROM REGION WHERE name = 'Auvergne-Rhône-Alpes')),
('07', 'Ardèche', (SELECT id_region FROM REGION WHERE name = 'Auvergne-Rhône-Alpes')),
('15', 'Cantal', (SELECT id_region FROM REGION WHERE name = 'Auvergne-Rhône-Alpes')),
('26', 'Drôme', (SELECT id_region FROM REGION WHERE name = 'Auvergne-Rhône-Alpes')),
('38', 'Isère', (SELECT id_region FROM REGION WHERE name = 'Auvergne-Rhône-Alpes')),
('42', 'Loire', (SELECT id_region FROM REGION WHERE name = 'Auvergne-Rhône-Alpes')),
('43', 'Haute-Loire', (SELECT id_region FROM REGION WHERE name = 'Auvergne-Rhône-Alpes')),
('63', 'Puy-de-Dôme', (SELECT id_region FROM REGION WHERE name = 'Auvergne-Rhône-Alpes')),
('69', 'Rhône', (SELECT id_region FROM REGION WHERE name = 'Auvergne-Rhône-Alpes')),
('73', 'Savoie', (SELECT id_region FROM REGION WHERE name = 'Auvergne-Rhône-Alpes')),
('74', 'Haute-Savoie', (SELECT id_region FROM REGION WHERE name = 'Auvergne-Rhône-Alpes'));

-- Bourgogne-Franche-Comté
INSERT INTO DEPARTMENT (dept_code, name, id_region) VALUES
('21', 'Côte-d''Or', (SELECT id_region FROM REGION WHERE name = 'Bourgogne-Franche-Comté')),
('25', 'Doubs', (SELECT id_region FROM REGION WHERE name = 'Bourgogne-Franche-Comté')),
('39', 'Jura', (SELECT id_region FROM REGION WHERE name = 'Bourgogne-Franche-Comté')),
('58', 'Nièvre', (SELECT id_region FROM REGION WHERE name = 'Bourgogne-Franche-Comté')),
('70', 'Haute-Saône', (SELECT id_region FROM REGION WHERE name = 'Bourgogne-Franche-Comté')),
('71', 'Saône-et-Loire', (SELECT id_region FROM REGION WHERE name = 'Bourgogne-Franche-Comté')),
('89', 'Yonne', (SELECT id_region FROM REGION WHERE name = 'Bourgogne-Franche-Comté')),
('90', 'Territoire de Belfort', (SELECT id_region FROM REGION WHERE name = 'Bourgogne-Franche-Comté'));

-- Bretagne
INSERT INTO DEPARTMENT (dept_code, name, id_region) VALUES
('22', 'Côtes-d''Armor', (SELECT id_region FROM REGION WHERE name = 'Bretagne')),
('29', 'Finistère', (SELECT id_region FROM REGION WHERE name = 'Bretagne')),
('35', 'Ille-et-Vilaine', (SELECT id_region FROM REGION WHERE name = 'Bretagne')),
('56', 'Morbihan', (SELECT id_region FROM REGION WHERE name = 'Bretagne'));

-- Centre-Val de Loire
INSERT INTO DEPARTMENT (dept_code, name, id_region) VALUES
('18', 'Cher', (SELECT id_region FROM REGION WHERE name = 'Centre-Val de Loire')),
('28', 'Eure-et-Loir', (SELECT id_region FROM REGION WHERE name = 'Centre-Val de Loire')),
('36', 'Indre', (SELECT id_region FROM REGION WHERE name = 'Centre-Val de Loire')),
('37', 'Indre-et-Loire', (SELECT id_region FROM REGION WHERE name = 'Centre-Val de Loire')),
('41', 'Loir-et-Cher', (SELECT id_region FROM REGION WHERE name = 'Centre-Val de Loire')),
('45', 'Loiret', (SELECT id_region FROM REGION WHERE name = 'Centre-Val de Loire'));

-- Corse
INSERT INTO DEPARTMENT (dept_code, name, id_region) VALUES
('20', 'Corse', (SELECT id_region FROM REGION WHERE name = 'Corse'));

-- Grand Est
INSERT INTO DEPARTMENT (dept_code, name, id_region) VALUES
('08', 'Ardennes', (SELECT id_region FROM REGION WHERE name = 'Grand Est')),
('10', 'Aube', (SELECT id_region FROM REGION WHERE name = 'Grand Est')),
('51', 'Marne', (SELECT id_region FROM REGION WHERE name = 'Grand Est')),
('52', 'Haute-Marne', (SELECT id_region FROM REGION WHERE name = 'Grand Est')),
('54', 'Meurthe-et-Moselle', (SELECT id_region FROM REGION WHERE name = 'Grand Est')),
('55', 'Meuse', (SELECT id_region FROM REGION WHERE name = 'Grand Est')),
('57', 'Moselle', (SELECT id_region FROM REGION WHERE name = 'Grand Est')),
('67', 'Bas-Rhin', (SELECT id_region FROM REGION WHERE name = 'Grand Est')),
('68', 'Haut-Rhin', (SELECT id_region FROM REGION WHERE name = 'Grand Est')),
('88', 'Vosges', (SELECT id_region FROM REGION WHERE name = 'Grand Est'));

-- Hauts-de-France
INSERT INTO DEPARTMENT (dept_code, name, id_region) VALUES
('02', 'Aisne', (SELECT id_region FROM REGION WHERE name = 'Hauts-de-France')),
('59', 'Nord', (SELECT id_region FROM REGION WHERE name = 'Hauts-de-France')),
('60', 'Oise', (SELECT id_region FROM REGION WHERE name = 'Hauts-de-France')),
('62', 'Pas-de-Calais', (SELECT id_region FROM REGION WHERE name = 'Hauts-de-France')),
('80', 'Somme', (SELECT id_region FROM REGION WHERE name = 'Hauts-de-France'));

-- Île-de-France
INSERT INTO DEPARTMENT (dept_code, name, id_region) VALUES
('75', 'Paris', (SELECT id_region FROM REGION WHERE name = 'Île-de-France')),
('77', 'Seine-et-Marne', (SELECT id_region FROM REGION WHERE name = 'Île-de-France')),
('78', 'Yvelines', (SELECT id_region FROM REGION WHERE name = 'Île-de-France')),
('91', 'Essonne', (SELECT id_region FROM REGION WHERE name = 'Île-de-France')),
('92', 'Hauts-de-Seine', (SELECT id_region FROM REGION WHERE name = 'Île-de-France')),
('93', 'Seine-Saint-Denis', (SELECT id_region FROM REGION WHERE name = 'Île-de-France')),
('94', 'Val-de-Marne', (SELECT id_region FROM REGION WHERE name = 'Île-de-France')),
('95', 'Val-d''Oise', (SELECT id_region FROM REGION WHERE name = 'Île-de-France'));

-- Normandie
INSERT INTO DEPARTMENT (dept_code, name, id_region) VALUES
('14', 'Calvados', (SELECT id_region FROM REGION WHERE name = 'Normandie')),
('27', 'Eure', (SELECT id_region FROM REGION WHERE name = 'Normandie')),
('50', 'Manche', (SELECT id_region FROM REGION WHERE name = 'Normandie')),
('61', 'Orne', (SELECT id_region FROM REGION WHERE name = 'Normandie')),
('76', 'Seine-Maritime', (SELECT id_region FROM REGION WHERE name = 'Normandie'));

-- Nouvelle-Aquitaine
INSERT INTO DEPARTMENT (dept_code, name, id_region) VALUES
('16', 'Charente', (SELECT id_region FROM REGION WHERE name = 'Nouvelle-Aquitaine')),
('17', 'Charente-Maritime', (SELECT id_region FROM REGION WHERE name = 'Nouvelle-Aquitaine')),
('19', 'Corrèze', (SELECT id_region FROM REGION WHERE name = 'Nouvelle-Aquitaine')),
('23', 'Creuse', (SELECT id_region FROM REGION WHERE name = 'Nouvelle-Aquitaine')),
('24', 'Dordogne', (SELECT id_region FROM REGION WHERE name = 'Nouvelle-Aquitaine')),
('33', 'Gironde', (SELECT id_region FROM REGION WHERE name = 'Nouvelle-Aquitaine')),
('40', 'Landes', (SELECT id_region FROM REGION WHERE name = 'Nouvelle-Aquitaine')),
('47', 'Lot-et-Garonne', (SELECT id_region FROM REGION WHERE name = 'Nouvelle-Aquitaine')),
('64', 'Pyrénées-Atlantiques', (SELECT id_region FROM REGION WHERE name = 'Nouvelle-Aquitaine')),
('79', 'Deux-Sèvres', (SELECT id_region FROM REGION WHERE name = 'Nouvelle-Aquitaine')),
('86', 'Vienne', (SELECT id_region FROM REGION WHERE name = 'Nouvelle-Aquitaine')),
('87', 'Haute-Vienne', (SELECT id_region FROM REGION WHERE name = 'Nouvelle-Aquitaine'));

-- Occitanie
INSERT INTO DEPARTMENT (dept_code, name, id_region) VALUES
('09', 'Ariège', (SELECT id_region FROM REGION WHERE name = 'Occitanie')),
('11', 'Aude', (SELECT id_region FROM REGION WHERE name = 'Occitanie')),
('12', 'Aveyron', (SELECT id_region FROM REGION WHERE name = 'Occitanie')),
('30', 'Gard', (SELECT id_region FROM REGION WHERE name = 'Occitanie')),
('31', 'Haute-Garonne', (SELECT id_region FROM REGION WHERE name = 'Occitanie')),
('32', 'Gers', (SELECT id_region FROM REGION WHERE name = 'Occitanie')),
('34', 'Hérault', (SELECT id_region FROM REGION WHERE name = 'Occitanie')),
('46', 'Lot', (SELECT id_region FROM REGION WHERE name = 'Occitanie')),
('48', 'Lozère', (SELECT id_region FROM REGION WHERE name = 'Occitanie')),
('65', 'Hautes-Pyrénées', (SELECT id_region FROM REGION WHERE name = 'Occitanie')),
('66', 'Pyrénées-Orientales', (SELECT id_region FROM REGION WHERE name = 'Occitanie')),
('81', 'Tarn', (SELECT id_region FROM REGION WHERE name = 'Occitanie')),
('82', 'Tarn-et-Garonne', (SELECT id_region FROM REGION WHERE name = 'Occitanie'));

-- Pays de la Loire
INSERT INTO DEPARTMENT (dept_code, name, id_region) VALUES
('44', 'Loire-Atlantique', (SELECT id_region FROM REGION WHERE name = 'Pays de la Loire')),
('49', 'Maine-et-Loire', (SELECT id_region FROM REGION WHERE name = 'Pays de la Loire')),
('53', 'Mayenne', (SELECT id_region FROM REGION WHERE name = 'Pays de la Loire')),
('72', 'Sarthe', (SELECT id_region FROM REGION WHERE name = 'Pays de la Loire')),
('85', 'Vendée', (SELECT id_region FROM REGION WHERE name = 'Pays de la Loire'));

-- Provence-Alpes-Côte d'Azur
INSERT INTO DEPARTMENT (dept_code, name, id_region) VALUES
('04', 'Alpes-de-Haute-Provence', (SELECT id_region FROM REGION WHERE name = 'Provence-Alpes-Côte d''Azur')),
('05', 'Hautes-Alpes', (SELECT id_region FROM REGION WHERE name = 'Provence-Alpes-Côte d''Azur')),
('06', 'Alpes-Maritimes', (SELECT id_region FROM REGION WHERE name = 'Provence-Alpes-Côte d''Azur')),
('13', 'Bouches-du-Rhône', (SELECT id_region FROM REGION WHERE name = 'Provence-Alpes-Côte d''Azur')),
('83', 'Var', (SELECT id_region FROM REGION WHERE name = 'Provence-Alpes-Côte d''Azur')),
('84', 'Vaucluse', (SELECT id_region FROM REGION WHERE name = 'Provence-Alpes-Côte d''Azur'));

-- Outre-Mer
INSERT INTO DEPARTMENT (dept_code, name, id_region) VALUES
('971', 'Guadeloupe', (SELECT id_region FROM REGION WHERE name = 'DOM-TOM')),
('972', 'Martinique', (SELECT id_region FROM REGION WHERE name = 'DOM-TOM')),
('973', 'Guyane', (SELECT id_region FROM REGION WHERE name = 'DOM-TOM')),
('974', 'La Réunion', (SELECT id_region FROM REGION WHERE name = 'DOM-TOM')),
('975', 'Saint-Pierre-et-Miquelon', (SELECT id_region FROM REGION WHERE name = 'DOM-TOM')),
('976', 'Mayotte', (SELECT id_region FROM REGION WHERE name = 'DOM-TOM')),
('984', 'TAAF', (SELECT id_region FROM REGION WHERE name = 'DOM-TOM')),
('986', 'Wallis-et-Futuna', (SELECT id_region FROM REGION WHERE name = 'DOM-TOM')),
('987', 'Polynésie française', (SELECT id_region FROM REGION WHERE name = 'DOM-TOM')),
('988', 'Nouvelle-Calédonie', (SELECT id_region FROM REGION WHERE name = 'DOM-TOM'));

INSERT INTO DEPARTMENT (dept_code, name, id_region) VALUES
('977', 'Saint-Barthélemy', (SELECT id_region FROM REGION WHERE name = 'DOM-TOM')),
('978', 'Saint-Martin', (SELECT id_region FROM REGION WHERE name = 'DOM-TOM')),
('989', 'Île de Clipperton', (SELECT id_region FROM REGION WHERE name = 'DOM-TOM'));

INSERT INTO DEPARTMENT (dept_code, name, id_region) VALUES
('99', 'Etranger',(SELECT id_region FROM REGION WHERE name = 'Etranger'))
