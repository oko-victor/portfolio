package main

import (
	"bufio"
	"fmt"
	"os"
	"strconv"
	"strings"
)

func calculate(firstNumber float64, operator string, secondNumber float64) (float64, error) {
	switch operator {
	case "+":
		return firstNumber + secondNumber, nil
	case "-":
		return firstNumber - secondNumber, nil
	case "*":
		return firstNumber * secondNumber, nil
	case "/":
		if secondNumber == 0 {
			return 0, fmt.Errorf("you cannot divide by zero")
		}
		return firstNumber / secondNumber, nil
	default:
		return 0, fmt.Errorf("choose one of these operators: +, -, *, /")
	}
}

func readLine(reader *bufio.Reader, prompt string) (string, error) {
	fmt.Print(prompt)
	line, err := reader.ReadString('\n')
	if err != nil && len(line) == 0 {
		return "", err
	}
	return strings.TrimSpace(line), nil
}

func readNumber(reader *bufio.Reader, prompt string) (float64, error) {
	input, err := readLine(reader, prompt)
	if err != nil {
		return 0, err
	}

	number, err := strconv.ParseFloat(input, 64)
	if err != nil {
		return 0, fmt.Errorf("please enter a valid number")
	}
	return number, nil
}

func main() {
	reader := bufio.NewReader(os.Stdin)
	fmt.Println("Simple Go Calculator")
	fmt.Println("Enter q at the operator prompt to quit.")

	for {
		operator, err := readLine(reader, "\nChoose an operator (+, -, *, /): ")
		if err != nil {
			fmt.Println("Goodbye!")
			return
		}
		if strings.ToLower(operator) == "q" {
			fmt.Println("Goodbye!")
			return
		}
		if operator != "+" && operator != "-" && operator != "*" && operator != "/" {
			fmt.Println("Please choose +, -, *, or /.")
			continue
		}

		firstNumber, err := readNumber(reader, "Enter the first number: ")
		if err != nil {
			fmt.Println("Invalid input:", err)
			continue
		}
		secondNumber, err := readNumber(reader, "Enter the second number: ")
		if err != nil {
			fmt.Println("Invalid input:", err)
			continue
		}

		result, err := calculate(firstNumber, operator, secondNumber)
		if err != nil {
			fmt.Println("Error:", err)
			continue
		}
		fmt.Printf("Result: %g %s %g = %g\n", firstNumber, operator, secondNumber, result)
	}
}
