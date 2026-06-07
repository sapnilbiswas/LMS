import re

file_path = '/Users/mac7/LMS/Mirai_LMS/apps/student/src/data/dsaSheets.ts'

with open(file_path, 'r') as f:
    content = f.read()

companies_list = [
    "['Google', 'Microsoft', 'Meta']",
    "['Amazon', 'Meta', 'Microsoft']",
    "['Apple', 'Google', 'Amazon']",
    "['Netflix', 'Google', 'Microsoft']",
    "['Meta', 'Amazon', 'Apple']",
    "['Microsoft', 'Google', 'Amazon']",
    "['Google', 'Meta', 'Apple']",
    "['Amazon', 'Microsoft', 'Netflix']"
]

idx = 0

def replacer(match):
    global idx
    topic = match.group(1)
    companies = companies_list[idx % len(companies_list)]
    idx += 1
    return f"topic: '{topic}', companies: {companies}, leetcodeUrl:"

# Regex to find: topic: '...', leetcodeUrl:
new_content = re.sub(r"topic:\s*'([^']+)',\s*leetcodeUrl:", replacer, content)

with open(file_path, 'w') as f:
    f.write(new_content)

print("Companies added via Python!")
