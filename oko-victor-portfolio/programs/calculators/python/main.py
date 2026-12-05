"""A small command-line calculator for practicing Python fundamentals."""


def calculate(first_number: float, operator: str, second_number: float) -> float:
    """Return the result of applying an operator to two numbers."""
    if operator == "+":
        return first_number + second_number
    if operator == "-":
        return first_number - second_number
    if operator == "*":
        return first_number * second_number
    if operator == "/":
        if second_number == 0:
            raise ZeroDivisionError("You cannot divide by zero.")
        return first_number / second_number

    raise ValueError("Choose one of these operators: +, -, *, /.")


def main() -> None:
    print("Simple Python Calculator")
    print("Enter q at the operator prompt to quit.")

    while True:
        operator = input("\nChoose an operator (+, -, *, /): ").strip()

        if operator.lower() == "q":
            print("Goodbye!")
            break

        if operator not in {"+", "-", "*", "/"}:
            print("Please choose +, -, *, or /.")
            continue

        try:
            first_number = float(input("Enter the first number: "))
            second_number = float(input("Enter the second number: "))
            result = calculate(first_number, operator, second_number)
        except ValueError as error:
            print(f"Invalid input: {error}")
            continue
        except ZeroDivisionError as error:
            print(error)
            continue

        print(f"Result: {first_number} {operator} {second_number} = {result}")


if __name__ == "__main__":
    main()
