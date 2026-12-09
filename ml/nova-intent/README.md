# Nova intent classifier

Small multilingual model that labels a message as one of: `chat`, `time`, `weather`, `route`, `image`, `presentation`, `code`.
Works for English, Tamil, Hindi and romanized Tamil/Hindi (Tanglish, Hinglish).

- Model: character n-gram (2-5) TF-IDF + logistic regression, trained in Python with scikit-learn.
- Size: about 0.6 MB (`model.json`). It runs in plain Node.js with `classify.js`, so it needs no Python and no GPU on the server.
- Training data: about 2,000 sentences generated from templates (`data_gen.py`, `fit2.py`).
- Results: 91% on the 56 sentences used while tuning, 79% on 28 fresh sentences never used for tuning (see `metrics.json`). The fresh figure is the realistic one. The model is weakest on unusual wording, so low-confidence results should fall back to normal chat.

Not connected to the running website yet. To use it: `import { classifyIntent } from './ml/nova-intent/classify.js'`.
Published copy of the model card and code: https://huggingface.co/sheikdawoodsd/nova-intent-classifier
