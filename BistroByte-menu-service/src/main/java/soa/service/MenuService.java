package soa.service;

import soa.dto.AvailabilityRequest;
import soa.dto.MenuItemRequest;
import soa.dto.MenuItemResponse;
import soa.entity.Category;
import soa.entity.MenuItem;
import soa.repository.MenuItemRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.NoSuchElementException;
import java.util.stream.Collectors;

@Service
public class MenuService {

    private final MenuItemRepository menuItemRepository;

    public MenuService(MenuItemRepository menuItemRepository) {
        this.menuItemRepository = menuItemRepository;
    }

    public List<MenuItemResponse> getAllMenuItems(Boolean available, Category category) {
        List<MenuItem> items;

        if (available != null && category != null) {
            items = menuItemRepository.findByCategoryAndAvailable(category, available);
        } else if (available != null) {
            items = menuItemRepository.findByAvailable(available);
        } else if (category != null) {
            items = menuItemRepository.findByCategory(category);
        } else {
            items = menuItemRepository.findAll();
        }

        return items.stream().map(this::mapToResponse).collect(Collectors.toList());
    }

    public MenuItemResponse getMenuItemById(Long id) {
        MenuItem item = menuItemRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Menu item not found with id: " + id));
        return mapToResponse(item);
    }

    @Transactional
    public MenuItemResponse createMenuItem(MenuItemRequest request) {
        MenuItem item = new MenuItem(
                request.getName(),
                request.getDescription(),
                request.getCategory(),
                request.getPrice(),
                request.getAvailable() != null ? request.getAvailable() : true,
                request.getPreparationTime()
        );

        MenuItem saved = menuItemRepository.save(item);
        return mapToResponse(saved);
    }

    @Transactional
    public MenuItemResponse updateMenuItem(Long id, MenuItemRequest request) {
        MenuItem item = menuItemRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Menu item not found with id: " + id));

        item.setName(request.getName());
        item.setDescription(request.getDescription());
        item.setCategory(request.getCategory());
        item.setPrice(request.getPrice());
        if (request.getAvailable() != null) {
            item.setAvailable(request.getAvailable());
        }
        item.setPreparationTime(request.getPreparationTime());

        MenuItem updated = menuItemRepository.save(item);
        return mapToResponse(updated);
    }

    @Transactional
    public MenuItemResponse updateAvailability(Long id, AvailabilityRequest request) {
        MenuItem item = menuItemRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Menu item not found with id: " + id));

        item.setAvailable(request.getAvailable());
        MenuItem updated = menuItemRepository.save(item);
        return mapToResponse(updated);
    }

    @Transactional
    public void deleteMenuItem(Long id) {
        if (!menuItemRepository.existsById(id)) {
            throw new NoSuchElementException("Menu item not found with id: " + id);
        }
        menuItemRepository.deleteById(id);
    }

    private MenuItemResponse mapToResponse(MenuItem item) {
        return new MenuItemResponse(
                item.getId(),
                item.getName(),
                item.getDescription(),
                item.getCategory(),
                item.getPrice(),
                item.isAvailable(),
                item.getPreparationTime(),
                item.getCreatedAt(),
                item.getUpdatedAt()
        );
    }
}

