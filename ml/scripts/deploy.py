try:
    from scripts.prediction import main
except ImportError:
    from prediction import main


if __name__ == "__main__":
    main()