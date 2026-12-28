# CCC – Chick Chack Car

האתר של CCC: בניית אתרים ומערכות דיגיטליות לסוכנויות רכב, מגרשי רכב וחברות טרייד-אין.

- האתר כולו בתיקייה `site/` ועולה לאוויר אוטומטית (GitHub Pages) בכל עדכון לענף `main`.
- כל העמודים נבנים מתבנית אחת: עורכים את `tools/site/pages/` ומריצים `python3 tools/site/build.py`.
- מרכז הלידים: `https://www.chiccheckcar.co.il/index.html#admin` (כניסה לצוות בלבד).
- האתר הקודם (הסוכנות) שמור במלואו בענף `backup/dealer-site`.

לראות את האתר במחשב:
```
cd site
python3 -m http.server 8080
```
ואז לפתוח http://localhost:8080
