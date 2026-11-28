package soa.repository;

import soa.entity.Category;
import soa.entity.MenuItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface MenuItemRepository extends JpaRepository<MenuItem, Long> {

    List<MenuItem> findByAvailable(boolean available);

    List<MenuItem> findByCategory(Category category);

    List<MenuItem> findByCategoryAndAvailable(Category category, boolean available);
}

