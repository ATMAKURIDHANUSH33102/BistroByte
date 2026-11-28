package soa.config;

import soa.entity.Category;
import soa.entity.MenuItem;
import soa.repository.MenuItemRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;

@Component
public class DataInitializer implements CommandLineRunner {

    private final MenuItemRepository menuItemRepository;

    public DataInitializer(MenuItemRepository menuItemRepository) {
        this.menuItemRepository = menuItemRepository;
    }

    @Override
    public void run(String... args) {
        if (menuItemRepository.count() == 0) {
            menuItemRepository.save(new MenuItem(
                    "Chicken Biryani",
                    "Hyderabadi style aromatic basmati rice cooked with tender spiced chicken pieces, served with raita",
                    Category.MAIN_COURSE,
                    new BigDecimal("280.00"),
                    true,
                    25
            ));

            menuItemRepository.save(new MenuItem(
                    "Paneer Butter Masala",
                    "Fresh cottage cheese simmered in a rich tomato, butter, and cashew gravy",
                    Category.MAIN_COURSE,
                    new BigDecimal("220.00"),
                    true,
                    20
            ));

            menuItemRepository.save(new MenuItem(
                    "Crispy Corn Chilli Pepper",
                    "Fried sweet corn tossed with bell peppers, spring onions, and zesty oriental seasoning",
                    Category.STARTER,
                    new BigDecimal("160.00"),
                    true,
                    15
            ));

            menuItemRepository.save(new MenuItem(
                    "Mango Lassi",
                    "Chilled, thick sweet alphonso mango puree whipped with creamy fresh yogurt",
                    Category.BEVERAGE,
                    new BigDecimal("90.00"),
                    true,
                    5
            ));

            menuItemRepository.save(new MenuItem(
                    "Gulab Jamun",
                    "Soft golden brown fried dumplings soaked in rose and cardamom flavored sugar syrup",
                    Category.DESSERT,
                    new BigDecimal("80.00"),
                    true,
                    5
            ));

            menuItemRepository.save(new MenuItem(
                    "Garlic Butter Naan",
                    "Traditional clay oven baked leavened bread brushed with fresh garlic infused butter",
                    Category.SIDE,
                    new BigDecimal("50.00"),
                    true,
                    10
            ));
        }
    }
}

