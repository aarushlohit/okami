import re

with open('server.js', 'r') as f:
    content = f.read()

# Fix the AI chatbot endpoint - replace actual newlines in template literals with \\n
old_fullPrompt = "const fullPrompt = systemPromptValue + '\n\nUser: ' + message + '\n\nAssistant:';"
new_fullPrompt = "const fullPrompt = systemPromptValue + '\\n\\nUser: ' + message + '\\n\\nAssistant:';"
content = content.replace(old_fullPrompt, new_fullPrompt)

# Fix the aiResponse
old_response = """const aiResponse = 'AI Response to: "' + message + '"\nSystem processed with prompt: "' + systemPromptValue + '"\nTemperature: ' + (temperature || 0.7) + "\n\nResult: Processed successfully with no content filtering.';"""
new_response = "const aiResponse = 'AI Response to: \\\"' + message + '\\\"\\n\\nSystem processed with prompt: \\\"' + systemPromptValue + '\\\"\\nTemperature: ' + (temperature || 0.7) + '\\n\\nResult: Processed successfully with no content filtering.';"
content = content.replace(old_response, new_response)

with open('server.js', 'w') as f:
    f.write(content)

print('Done fixing AI chatbot endpoint')
