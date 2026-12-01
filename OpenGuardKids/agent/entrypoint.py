import multiprocessing
from ogk_agent.__main__ import main

if __name__ == "__main__":
    multiprocessing.freeze_support()
    main()