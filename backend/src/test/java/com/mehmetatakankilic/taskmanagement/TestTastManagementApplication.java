package com.mehmetatakankilic.taskmanagement;

import org.springframework.boot.SpringApplication;

public class TestTastManagementApplication {

	public static void main(String[] args) {
		SpringApplication.from(TastManagementApplication::main).with(TestcontainersConfiguration.class).run(args);
	}

}
