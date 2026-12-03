/** Xác thực JWT access/refresh, SecurityFilterChain và phân quyền (GĐ2). */
@org.springframework.modulith.ApplicationModule(
		displayName = "Xác thực & Phân quyền",
		allowedDependencies = { "common", "user" })
package vn.mathlab.auth;
