package com.kaffeion.domain;

import jakarta.persistence.*;

// One row, id 1: the name and notice shown across the app.
@Entity
@Table(name = "restaurant_settings")
public class RestaurantSettings {
    @Id
    public Long id = 1L;
    public String name = "Kaffeion";
    public String tagline = "Restaurant Manager";
    public String owner = "Admin";
    @Column(length = 500)
    public String banner = "";
    public String noticeTitle = "Today’s special";
    @Column(length = 1000)
    public String noticeText = "Write today’s offer or a note for the team here. You can change it in Settings.";
}
