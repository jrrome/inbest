package gal.usc.etse.inbest.controller;

import gal.usc.etse.inbest.model.dto.CreateOrderRequest;
import gal.usc.etse.inbest.model.dto.Order;
import gal.usc.etse.inbest.model.entity.OrderStatus;
import gal.usc.etse.inbest.model.entity.User;
import gal.usc.etse.inbest.service.OrderService;
import gal.usc.etse.inbest.service.UserService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

@RestController
@RequestMapping("/api/me/orders")
public class OrderController {

    private final OrderService orderService;
    private final UserService userService;

    public OrderController(OrderService orderService, UserService userService) {
        this.orderService = orderService;
        this.userService = userService;
    }

    @GetMapping
    public ResponseEntity<Page<Order>> getOrders(@AuthenticationPrincipal Jwt jwt,
            @RequestParam(name = "status", required = false) OrderStatus status,
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
        User user = userService.getOrCreate(jwt);
        Page<Order> page = orderService.findByUserId(user.getId(), status, pageable).map(Order::from);
        return ResponseEntity.ok(page);
    }

    @GetMapping("/{id}")
    public ResponseEntity<Order> getOrder(@PathVariable("id") Long id, @AuthenticationPrincipal Jwt jwt) {
        User user = userService.getOrCreate(jwt);
        return ResponseEntity.of(orderService.findByIdAndUserId(id, user.getId()).map(Order::from));
    }

    // La orden se empareja al crearla, así que la respuesta ya trae su estado tras los trades
    @PostMapping
    public ResponseEntity<Order> createOrder(@Valid @RequestBody CreateOrderRequest request,
                                             @AuthenticationPrincipal Jwt jwt) {
        User user = userService.getOrCreate(jwt);
        Order dto = Order.from(orderService.create(user, request));
        var location = ServletUriComponentsBuilder.fromCurrentRequest().path("/{id}").buildAndExpand(dto.id()).toUri();
        return ResponseEntity.created(location).body(dto);
    }

    //No borra la orden: la deja como CANCELLED y la devuelve
    @DeleteMapping("/{id}")
    public ResponseEntity<Order> cancelOrder(@PathVariable("id") Long orderId, @AuthenticationPrincipal Jwt jwt) {
        User user = userService.getOrCreate(jwt);
        return ResponseEntity.ok(Order.from(orderService.cancel(orderId, user.getId())));
    }
}
