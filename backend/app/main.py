if __name__ == "__main__" and not __package__:
    import sys
    from pathlib import Path

    # Resolve the app package before the sibling app.py script.
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.app import app

if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app)
