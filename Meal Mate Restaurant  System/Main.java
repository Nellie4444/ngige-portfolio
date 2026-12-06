import java.util.Scanner;
// MEAL CLASS
class Meal {
    String name;
    String category;
    double price;

    Meal(String name, String category, double price) {
        this.name = name;
        this.category = category;
        this.price = price;
    }
}

// ORDER CLASS
class Order {
    int orderId;
    String customer;
    int table;
    int[] items;
    double total;
    double discount;
    String payment;
    String status;

    Order(int id, String name, int tableNo, int[] cart,
          double subtotal, double discountAmount,
          String paymentMethod) {

        orderId = id;
        customer = name;
        table = tableNo;
        items = cart.clone();
        discount = discountAmount;
        total = subtotal - discountAmount;
        payment = paymentMethod;
        status = "Pending";
    }
}

// MAIN CLASS
public class Main {

    static Scanner input = new Scanner(System.in);

    static final int MAX_MEALS = 50;
    static final int MAX_ORDERS = 100;

    static Meal[] meals = new Meal[MAX_MEALS];
    static int[] cart = new int[MAX_MEALS];
    static Order[] orders = new Order[MAX_ORDERS];

    static int mealCount = 10;
    static int orderCount = 0;
    static int nextOrderId = 1001;

    static String customer;
    static int table;

    static double dailySales = 0;

    // READ INTEGER INPUT
    public static int readInt(String message) {

        while (true) {
            System.out.print(message);

            try {
                return Integer.parseInt(input.nextLine());

            } catch (NumberFormatException e) {
                System.out.println("Please enter a valid number.");
            }
        }
    }

    // READ PRICE INPUT
    public static double readPrice(String message) {

        while (true) {
            System.out.print(message);

            try {
                double price = Double.parseDouble(input.nextLine());

                if (price > 0) {
                    return price;
                }

                System.out.println("Price must be greater than zero.");

            } catch (NumberFormatException e) {
                System.out.println("Enter a valid price.");
            }
        }
    }

    // INITIALIZE FOOD MENU
    public static void initializeMeals() {

        meals[0] = new Meal("Ugali and Beef", "Main Course", 250);
        meals[1] = new Meal("Chicken and Rice", "Main Course", 350);
        meals[2] = new Meal("Pilau", "Main Course", 200);
        meals[3] = new Meal("Fish and Chips", "Main Course", 400);
        meals[4] = new Meal("Beef Burger", "Fast Food", 300);
        meals[5] = new Meal("Chicken Pizza", "Fast Food", 650);
        meals[6] = new Meal("French Fries", "Fast Food", 150);
        meals[7] = new Meal("Fresh Juice", "Drinks", 100);
        meals[8] = new Meal("Soda", "Drinks", 80);
        meals[9] = new Meal("Ice Cream", "Dessert", 120);
    }

    // CUSTOMER REGISTRATION
    public static void welcome() {

        System.out.println("\nWELCOME TO MEALMATE");
        System.out.println("RESTAURANT MANAGEMENT SYSTEM");

        System.out.print("Enter customer name: ");
        customer = input.nextLine();

        table = readInt("Enter table number: ");

        System.out.println("Welcome, " + customer);
    }

    // DISPLAY FOOD MENU
    public static void displayMenu() {

        System.out.println("\nAVAILABLE MEALS");

        String category = "";

        for (int i = 0; i < mealCount; i++) {

            if (!meals[i].category.equalsIgnoreCase(category)) {

                category = meals[i].category;

                System.out.println("\n" + category);
            }

            System.out.printf("%d. %-23s Ksh %.2f%n",
                    i + 1, meals[i].name, meals[i].price);
        }
    }

    // SEARCH FOR FOOD
    public static void searchFood() {

        System.out.print("Enter food name to search: ");
        String search = input.nextLine();

        boolean found = false;

        for (int i = 0; i < mealCount; i++) {

            if (meals[i].name.toLowerCase()
                    .contains(search.toLowerCase())) {

                System.out.printf("%d. %s - Ksh %.2f%n",
                        i + 1, meals[i].name, meals[i].price);

                found = true;
            }
        }

        if (!found) {
            System.out.println("No matching food found.");
        }
    }

    // ADD MEAL TO CART
    public static void addOrder() {

        displayMenu();

        int choice = readInt("\nEnter meal number (0 to cancel): ");

        if (choice == 0) {
            return;
        }

        if (choice < 1 || choice > mealCount) {
            System.out.println("Invalid meal selection.");
            return;
        }

        int quantity = readInt("Enter quantity: ");

        if (quantity <= 0) {
            System.out.println("Invalid quantity.");
            return;
        }

        cart[choice - 1] += quantity;

        System.out.println("Meal added successfully.");
    }

    // CALCULATE SUBTOTAL
    public static double calculateSubtotal() {

        double subtotal = 0;

        for (int i = 0; i < mealCount; i++) {

            subtotal += meals[i].price * cart[i];
        }

        return subtotal;
    }

    // VIEW SHOPPING CART
    public static void viewCart() {

        System.out.println("\nYOUR SHOPPING CART");

        boolean empty = true;

        for (int i = 0; i < mealCount; i++) {

            if (cart[i] > 0) {

                double amount = meals[i].price * cart[i];

                System.out.printf("%d. %-23s Quantity: %d  Ksh %.2f%n",
                        i + 1, meals[i].name, cart[i], amount);

                empty = false;
            }
        }

        if (empty) {
            System.out.println("Your cart is empty.");
        } else {
            System.out.printf("Subtotal: Ksh %.2f%n",
                    calculateSubtotal());
        }
    }

    // REMOVE MEAL FROM CART
    public static void removeOrder() {

        viewCart();

        int choice = readInt("\nEnter meal number to remove (0 to cancel): ");

        if (choice == 0) {
            return;
        }

        if (choice < 1 || choice > mealCount ||
                cart[choice - 1] == 0) {

            System.out.println("Invalid selection.");
            return;
        }

        int quantity = readInt("Enter quantity to remove: ");

        if (quantity <= 0 || quantity > cart[choice - 1]) {

            System.out.println("Invalid quantity.");
            return;
        }

        cart[choice - 1] -= quantity;

        System.out.println("Cart updated successfully.");
    }

    // CALCULATE DISCOUNT
    public static double calculateDiscount() {

        double subtotal = calculateSubtotal();

        if (subtotal >= 1000) {
            return subtotal * 0.10;
        }

        return 0;
    }

    // CHECKOUT
    public static void checkout() {

        double subtotal = calculateSubtotal();

        if (subtotal == 0) {
            System.out.println("Your cart is empty.");
            return;
        }

        if (orderCount >= MAX_ORDERS) {
            System.out.println("Order storage is full.");
            return;
        }

        double discount = calculateDiscount();
        double total = subtotal - discount;

        System.out.println("\nCHECKOUT");

        System.out.printf("Subtotal: Ksh %.2f%n", subtotal);
        System.out.printf("Discount: Ksh %.2f%n", discount);
        System.out.printf("Total: Ksh %.2f%n", total);

        System.out.println("\nPAYMENT METHODS");
        System.out.println("1. Cash");
        System.out.println("2. M-Pesa");
        System.out.println("3. Card");

        int choice = readInt("Select payment method: ");

        String method;

        switch (choice) {

            case 1:
                method = "Cash";
                break;

            case 2:
                method = "M-Pesa";
                break;

            case 3:
                method = "Card";
                break;

            default:
                System.out.println("Invalid payment option.");
                return;
        }

        System.out.println("Payment successful (Simulation).");

        Order newOrder = new Order(
                nextOrderId,
                customer,
                table,
                cart,
                subtotal,
                discount,
                method
        );

        orders[orderCount] = newOrder;

        orderCount++;
        nextOrderId++;

        dailySales += total;

        generateReceipt(newOrder);

        for (int i = 0; i < MAX_MEALS; i++) {
            cart[i] = 0;
        }
    }

    // GENERATE RECEIPT
    public static void generateReceipt(Order order) {

        System.out.println("\nMEALMATE RESTAURANT");
        System.out.println("CUSTOMER RECEIPT");

        System.out.println("Order ID: " + order.orderId);
        System.out.println("Customer: " + order.customer);
        System.out.println("Table: " + order.table);

        System.out.println("\nORDER DETAILS");

        for (int i = 0; i < mealCount; i++) {

            if (order.items[i] > 0) {

                System.out.printf("%-23s Quantity: %d%n",
                        meals[i].name, order.items[i]);
            }
        }

        System.out.printf("Subtotal: Ksh %.2f%n",
                order.total + order.discount);

        System.out.printf("Discount: Ksh %.2f%n",
                order.discount);

        System.out.printf("Total: Ksh %.2f%n",
                order.total);

        System.out.println("Payment: " + order.payment);
        System.out.println("Order Status: " + order.status);

        System.out.println("Thank you for choosing MealMate.");
    }

    // TRACK ORDER
    public static void trackOrder() {

        if (orderCount == 0) {
            System.out.println("No orders available.");
            return;
        }

        int id = readInt("Enter your Order ID: ");

        for (int i = 0; i < orderCount; i++) {

            if (orders[i].orderId == id) {

                System.out.println("Order ID: " + id);
                System.out.println("Customer: " + orders[i].customer);
                System.out.println("Current Status: " + orders[i].status);

                return;
            }
        }

        System.out.println("Order not found.");
    }

    // VIEW ORDER HISTORY
    public static void orderHistory() {

        System.out.println("\nORDER HISTORY");

        if (orderCount == 0) {
            System.out.println("No previous orders.");
            return;
        }

        for (int i = 0; i < orderCount; i++) {

            System.out.println("\nOrder ID: " + orders[i].orderId);
            System.out.println("Customer: " + orders[i].customer);
            System.out.println("Table: " + orders[i].table);

            System.out.printf("Total: Ksh %.2f%n",
                    orders[i].total);

            System.out.println("Payment: " + orders[i].payment);
            System.out.println("Status: " + orders[i].status);
        }
    }

    // ADMIN LOGIN
    public static void adminLogin() {

        System.out.print("Enter admin PIN: ");
        String pin = input.nextLine();

        if (pin.equals("1234")) {

            System.out.println("Admin login successful.");

            adminMenu();

        } else {
            System.out.println("Incorrect PIN.");
        }
    }

    // ADMIN DASHBOARD
    public static void adminMenu() {

        boolean adminRunning = true;

        while (adminRunning) {

            System.out.println("\nADMIN DASHBOARD");

            System.out.println("1. Add New Meal");
            System.out.println("2. Change Meal Price");
            System.out.println("3. Update Order Status");
            System.out.println("4. View All Orders");
            System.out.println("5. Daily Sales Report");
            System.out.println("6. Return to Main Menu");

            int choice = readInt("Choose option: ");

            switch (choice) {

                case 1:
                    addNewMeal();
                    break;

                case 2:
                    changePrice();
                    break;

                case 3:
                    updateOrderStatus();
                    break;

                case 4:
                    orderHistory();
                    break;

                case 5:
                    salesReport();
                    break;

                case 6:
                    adminRunning = false;
                    break;

                default:
                    System.out.println("Invalid choice.");
            }
        }
    }

    // ADD NEW MEAL
    public static void addNewMeal() {

        if (mealCount >= MAX_MEALS) {
            System.out.println("Menu is full.");
            return;
        }

        System.out.print("Enter meal name: ");
        String name = input.nextLine();

        System.out.print("Enter food category: ");
        String category = input.nextLine();

        double price = readPrice("Enter meal price: ");

        meals[mealCount] = new Meal(name, category, price);

        mealCount++;

        System.out.println("New meal added successfully.");
    }

    // CHANGE MEAL PRICE
    public static void changePrice() {

        displayMenu();

        int choice = readInt("Select meal number: ");

        if (choice < 1 || choice > mealCount) {
            System.out.println("Invalid selection.");
            return;
        }

        double newPrice = readPrice("Enter new price: ");

        meals[choice - 1].price = newPrice;

        System.out.println("Meal price updated successfully.");
    }

    // UPDATE ORDER STATUS
    public static void updateOrderStatus() {

        if (orderCount == 0) {
            System.out.println("No orders available.");
            return;
        }

        int id = readInt("Enter order ID: ");

        Order selected = null;

        for (int i = 0; i < orderCount; i++) {

            if (orders[i].orderId == id) {
                selected = orders[i];
                break;
            }
        }

        if (selected == null) {
            System.out.println("Order not found.");
            return;
        }

        System.out.println("1. Pending");
        System.out.println("2. Preparing");
        System.out.println("3. Ready");

        int choice = readInt("Choose new status: ");

        switch (choice) {

            case 1:
                selected.status = "Pending";
                break;

            case 2:
                selected.status = "Preparing";
                break;

            case 3:
                selected.status = "Ready";
                break;

            default:
                System.out.println("Invalid status.");
                return;
        }

        System.out.println("Order status updated successfully.");
    }

    // DAILY SALES REPORT
    public static void salesReport() {

        System.out.println("\nRESTAURANT SALES REPORT");

        System.out.println("Total Orders: " + orderCount);

        System.out.printf("Total Sales: Ksh %.2f%n", dailySales);

        if (orderCount > 0) {

            System.out.printf("Average Order: Ksh %.2f%n",
                    dailySales / orderCount);
        }

        System.out.println("Sales are recorded for this program session only.");
    }

    // MAIN METHOD
    public static void main(String[] args) {

        initializeMeals();

        welcome();

        boolean running = true;

        while (running) {

            System.out.println("\nMEALMATE MAIN MENU");

            System.out.println("1. View Food Menu");
            System.out.println("2. Search for Food");
            System.out.println("3. Add Meal to Cart");
            System.out.println("4. View Shopping Cart");
            System.out.println("5. Remove Meal");
            System.out.println("6. Checkout and Pay");
            System.out.println("7. Track My Order");
            System.out.println("8. Order History");
            System.out.println("9. Admin Dashboard");
            System.out.println("10. Exit");

            int choice = readInt("Enter your choice: ");

            switch (choice) {

                case 1:
                    displayMenu();
                    break;

                case 2:
                    searchFood();
                    break;

                case 3:
                    addOrder();
                    break;

                case 4:
                    viewCart();
                    break;

                case 5:
                    removeOrder();
                    break;

                case 6:
                    checkout();
                    break;

                case 7:
                    trackOrder();
                    break;

                case 8:
                    orderHistory();
                    break;

                case 9:
                    adminLogin();
                    break;

                case 10:
                    System.out.println("Thank you for choosing MealMate, "
                            + customer + ".");
                    running = false;
                    break;

                default:
                    System.out.println("Invalid option. Try again.");
            }
        }

        input.close();
    }
}
