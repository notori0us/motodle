terraform {
  # Shared state bucket and this repo's two CI roles live in terraform-aws
  # (bootstrap/ and ci_motodle.tf). Runs are GitHub Actions: .github/workflows/terraform.yml.
  backend "s3" {
    bucket       = "reenchree-tfstate-051946164308"
    key          = "motodle/terraform.tfstate"
    region       = "us-west-2"
    use_lockfile = true
    encrypt      = true
  }
}
