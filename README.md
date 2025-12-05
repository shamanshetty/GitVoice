# 🎧 GitVoice: The Audio Code Narrator

<img width="1024" height="559" alt="image" src="https://github.com/user-attachments/assets/839426d8-a3e7-4342-a3be-bcb2314eb1dc" />

<div align="center">

**🏆 Submitted for Murf Voice Agent Hackathon 2025**

[![Murf AI](https://img.shields.io/badge/Murf%20AI-Falcon-8A2BE2?style=for-the-badge)](https://murf.ai/)
[![Gemini](https://img.shields.io/badge/Google%20Gemini-8E75B2?style=for-the-badge&logo=google%20gemini&logoColor=white)](https://deepmind.google/technologies/gemini/)
[![Deepgram](https://img.shields.io/badge/Deepgram-13EF93?style=for-the-badge&logo=deepgram&logoColor=black)](https://deepgram.com/)

</div>

---

## 💡 The Problem
Developers spend **70% of their time reading code**. For visually impaired developers, auditory learners, or just tired engineers, staring at walls of text to understand complex logic is a massive bottleneck.

**GitVoice** solves this by giving code a voice. It transforms any GitHub repository into an interactive audio walkthrough, allowing you to "listen" to the logic instead of just reading syntax.




## 🚀 Key Features

* **🔗 Repo-to-Audio:** Simply paste a GitHub URL (e.g., `github.com/user/repo/blob/main/app.py`) and get an instant audio explanation.
* **⚡ Zero-Latency Narrations:** Powered by **Murf Falcon**, the voice generation is near-instant, making it feel like a live conversation.
* **🧠 Logic Translation:** Instead of reading code literally (e.g., "def underscore init"), it explains the *intent* (e.g., "This function initializes the database connection...").
* **🗣️ Conversational Q&A:** Don't understand a specific function? Just ask: *"Why did they use a while loop here?"* and get a spoken answer instantly.

## 🛠️ How it Works (Architecture)
<img width="1910" height="861" alt="image" src="https://github.com/user-attachments/assets/5a28d8a3-aa14-4a91-b81d-5f73e61e5025" />

1.  **Input:** User provides a GitHub URL or voice question (via **Deepgram**).
2.  **Processing:** * The app fetches raw code from GitHub.
    * **Google Gemini 1.5 Flash** analyzes the code logic and generates a "narrative script".
3.  **Output:** * **Murf Falcon API** streams the text-to-speech audio in real-time.
    * Streamlit plays the audio instantly to the user.


## 🏆 Why Murf Falcon?
We chose **Murf Falcon** specifically for its **latency** and **human-like prosody**. 
* **Speed:** In a conversational coding tool, waiting 5 seconds for an answer breaks the flow. Falcon delivers audio in milliseconds.
* **Clarity:** Explaining technical concepts requires clear articulation, which standard TTS engines often struggle with.

---
