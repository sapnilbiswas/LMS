const fs = require('fs');

const path = '/Users/mac7/LMS/Mirai_LMS/apps/student/src/data/dsaSheets.ts';
let content = fs.readFileSync(path, 'utf8');

const companiesList = [
  "['Google', 'Microsoft', 'Meta']",
  "['Amazon', 'Meta', 'Microsoft']",
  "['Apple', 'Google', 'Amazon']",
  "['Netflix', 'Google', 'Microsoft']",
  "['Meta', 'Amazon', 'Apple']",
  "['Microsoft', 'Google', 'Amazon']",
  "['Google', 'Meta', 'Apple']",
  "['Amazon', 'Microsoft', 'Netflix']"
];

let idx = 0;
// Find objects that lack `companies:` and have `leetcodeUrl:`
content = content.replace(/topic: '([^']+)', leetcodeUrl:/g, (match, topic) => {
  const companies = companiesList[idx % companiesList.length];
  idx++;
  return `topic: '${topic}', companies: ${companies}, leetcodeUrl:`;
});

fs.writeFileSync(path, content, 'utf8');
console.log('Successfully added companies to all problems!');
